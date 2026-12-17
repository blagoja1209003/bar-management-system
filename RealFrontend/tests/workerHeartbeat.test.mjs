// Run: node --experimental-vm-modules --test tests/workerHeartbeat.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';

async function loadModule(path, dependencies, globals = {}) {
  const context = vm.createContext({ AbortController, ...globals });
  const source = await readFile(new URL(`../src/${path}`, import.meta.url), 'utf8');
  const module = new vm.SourceTextModule(source, { context });
  await module.link((name) => {
    const exports = dependencies[name];
    assert.ok(exports, `Unexpected import: ${name}`);
    return new vm.SyntheticModule(Object.keys(exports), function () {
      for (const [key, value] of Object.entries(exports)) this.setExport(key, value);
    }, { context });
  });
  await module.evaluate();
  return module.namespace;
}

async function fixture(enabled = true, request = async () => {}) {
  let now = 0;
  let id = 0;
  let effect;
  const timers = new Map();
  const calls = [];
  const redirects = [];
  const windowEvents = new EventTarget();
  const document = new EventTarget();
  document.visibilityState = 'visible';
  const addTimer = (fn, delay, interval = false) => {
    const key = ++id;
    timers.set(key, { fn, at: now + delay, delay, interval });
    return key;
  };
  const window = {
    navigator: { onLine: true },
    setTimeout: (fn, delay) => addTimer(fn, delay),
    setInterval: (fn, delay) => addTimer(fn, delay, true),
    clearTimeout: (key) => timers.delete(key),
    clearInterval: (key) => timers.delete(key),
    addEventListener: (...args) => windowEvents.addEventListener(...args),
    removeEventListener: (...args) => windowEvents.removeEventListener(...args),
  };
  const { useWorkerHeartbeat } = await loadModule('hooks/useWorkerHeartbeat.js', {
    react: { useEffect: (callback) => { effect = callback; } },
    'react-router-dom': { useNavigate: () => (...args) => redirects.push(args) },
    '../api/tablets': {
      sendTabletHeartbeat: (options) => {
        calls.push(options);
        return request(options);
      },
      isTabletNotVerifiedError: (error) => error.status === 403 && error.code === 'TABLET_NOT_VERIFIED',
    },
  }, { window, document });
  useWorkerHeartbeat(enabled);
  const cleanup = effect() ?? (() => {});
  const flush = async () => { await Promise.resolve(); await Promise.resolve(); };
  await flush();
  return {
    calls, redirects, cleanup, timers, window, document,
    online: async () => { windowEvents.dispatchEvent(new Event('online')); await flush(); },
    visible: async () => { document.dispatchEvent(new Event('visibilitychange')); await flush(); },
    advance: async (milliseconds) => {
      const end = now + milliseconds;
      while (true) {
        const entry = [...timers].sort((a, b) => a[1].at - b[1].at)[0];
        if (!entry || entry[1].at > end) break;
        const [key, timer] = entry;
        now = timer.at;
        if (timer.interval) timer.at += timer.delay;
        else timers.delete(key);
        timer.fn();
        await flush();
      }
      now = end;
    },
  };
}

test('disabled guard: no heartbeat, timers or reconnect activity', async () => {
  const f = await fixture(false);
  await f.advance(300_000);
  await f.online();
  await f.visible();
  assert.equal(f.calls.length, 0);
  assert.equal(f.timers.size, 0);
});

test('immediate heartbeat, every minute, and no calls after cleanup', async () => {
  const f = await fixture();
  assert.equal(f.calls.length, 1);
  await f.advance(59_999);
  assert.equal(f.calls.length, 1);
  await f.advance(1);
  assert.equal(f.calls.length, 2);
  f.cleanup();
  await f.advance(300_000);
  await f.online();
  await f.visible();
  assert.equal(f.calls.length, 2);
  assert.equal(f.timers.size, 0);
});

test('offline skips requests; reconnect and visibility resume promptly', async () => {
  const f = await fixture();
  f.window.navigator.onLine = false;
  await f.advance(120_000);
  assert.equal(f.calls.length, 1);
  f.window.navigator.onLine = true;
  await f.online();
  assert.equal(f.calls.length, 2);
  f.document.visibilityState = 'hidden';
  await f.visible();
  assert.equal(f.calls.length, 2);
  f.document.visibilityState = 'visible';
  await f.visible();
  assert.equal(f.calls.length, 3);
  f.cleanup();
});

test('network failures retry without redirecting or ending the session', async () => {
  const f = await fixture(true, async () => { throw new TypeError('Failed to fetch'); });
  await f.advance(60_000);
  assert.equal(f.calls.length, 2);
  assert.equal(f.redirects.length, 0);
  f.cleanup();
});

test('no overlapping requests; timeout aborts; cleanup aborts in-flight request', async () => {
  const f = await fixture(true, ({ signal }) => new Promise((resolve, reject) => {
    signal.addEventListener('abort', () => reject(new Error('Aborted')));
  }));
  await f.online();
  assert.equal(f.calls.length, 1);
  await f.advance(15_000);
  assert.equal(f.calls[0].signal.aborted, true);
  await f.advance(45_000);
  assert.equal(f.calls.length, 2);
  f.cleanup();
  assert.equal(f.calls[1].signal.aborted, true);
});

for (const [error, destination] of [
  [{ status: 403, code: 'TABLET_NOT_VERIFIED' }, '/tablet-not-registered'],
  [{ status: 401, code: 'UNAUTHORIZED' }, '/sign-in'],
  [{ status: 403, code: 'SESSION_ENDED' }, '/sign-in'],
  [{ status: 403, code: 'ACCOUNT_DISABLED' }, '/sign-in'],
]) {
  test(`${error.code} stops heartbeats and redirects`, async () => {
    const f = await fixture(true, async () => { throw error; });
    assert.equal(f.redirects[0][0], destination);
    await f.advance(180_000);
    assert.equal(f.calls.length, 1);
    f.cleanup();
  });
}

test('PIN adapter uses reset-pin, preserves leading zeros, and accepts 204', async () => {
  const calls = [];
  const api = await loadModule('api/employees.js', {
    './http': { apiRequest: async (...args) => { calls.push(args); return null; } },
  });
  await api.resetEmployeePin({ employeeId: 'employee/1', newPin: '0123' });
  assert.equal(calls[0][0], '/api/employees/employee%2F1/reset-pin');
  assert.equal(calls[0][1].method, 'PATCH');
  assert.equal(calls[0][1].body.pin, '0123');
});

test('manager session ending sends the employee ID in the path and the reason in the body', async () => {
  const calls = [];
  const api = await loadModule('api/employees.js', {
    './http': { apiRequest: async (...args) => { calls.push(args); return { ended: true }; } },
  });
  const response = await api.forceSignOutEmployee({ employeeId: 'employee/1' });
  assert.equal(calls[0][0], '/api/employees/employee%2F1/force-sign-out');
  assert.equal(calls[0][1].method, 'PATCH');
  assert.equal(calls[0][1].body.reason, 'Session ended from management overview');
  assert.equal(response.ended, true);
});

test('heartbeat sends tablet token, no body, and passes the abort signal', async () => {
  const calls = [];
  const api = await loadModule('api/tablets.js', {
    './http': { apiRequest: async (...args) => { calls.push(args); return null; } },
  }, { localStorage: { getItem: () => 'test-tablet-token' } });
  const controller = new AbortController();
  await api.sendTabletHeartbeat({ signal: controller.signal });
  const [path, options] = calls[0];
  assert.equal(path, '/api/tablets/heartbeat');
  assert.equal(options.method, 'POST');
  assert.equal(options.headers['X-Tablet-Token'], 'test-tablet-token');
  assert.equal(options.body, undefined);
  assert.equal(options.signal, controller.signal);
});
