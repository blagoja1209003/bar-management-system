// Run: node --experimental-vm-modules --test tests/overviewAccess.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import vm from 'node:vm';
import * as React from 'react';
import * as jsxRuntime from 'react/jsx-runtime';
import { renderToStaticMarkup } from 'react-dom/server';
import { Link, MemoryRouter } from 'react-router-dom';
import { transformWithOxc } from 'vite';

async function loadModule(path, dependencies, globals = {}) {
  let source = await readFile(new URL(`../src/${path}`, import.meta.url), 'utf8');
  if (path.endsWith('.jsx')) {
    source = (await transformWithOxc(source, path, { jsx: { runtime: 'automatic' } })).code;
  }
  const context = vm.createContext(globals);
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

const { LiveViewStatus } = await loadModule('components/ui/management/live/LiveViewStatus.jsx', {
  'react/jsx-runtime': jsxRuntime,
  'react-router-dom': { Link },
  '../../DismissibleNotice': {
    DismissibleNotice: ({ children }) => React.createElement('p', null, children),
  },
});
const render = (props) => renderToStaticMarkup(
  React.createElement(MemoryRouter, null, React.createElement(LiveViewStatus, props)),
);

test('permission error offers sign-in instead of Retry', () => {
  const html = render({ isAccessDenied: true, onRetry: () => {} });
  assert.match(html, /Management access required/);
  assert.match(html, /href="\/sign-in"/);
  assert.match(html, /Sign in as manager/);
  assert.doesNotMatch(html, /Retry/);
});

test('temporary failures still offer Retry; loading has no action', () => {
  assert.match(render({ error: 'Server unavailable', onRetry: () => {} }), /Retry/);
  assert.doesNotMatch(render({ isLoading: true }), /Retry|Sign in as manager/);
  assert.doesNotMatch(render({ error: 'No handler supplied' }), /Retry/);
});

test('403 clears cached data and closes live subscription; transient errors remain retryable', async () => {
  const states = [];
  const effects = [];
  let stateIndex;
  let effectIndex;
  let subscriptions = 0;
  let closed = 0;
  let result = { summary: {}, stations: [] };
  let failure = null;
  // Minimal hook harness: retains state and runs effect cleanup when dependencies change.
  const react = {
    useState(initial) {
      const i = stateIndex++;
      if (!(i in states)) states[i] = initial;
      return [states[i], (value) => { states[i] = typeof value === 'function' ? value(states[i]) : value; }];
    },
    useCallback: (callback) => callback,
    useEffect(callback, deps) {
      const i = effectIndex++;
      // refresh is stable in React (useCallback([])); compare only the access dependency here.
      const accessDependency = deps.length > 1 ? deps[1] : undefined;
      if (!effects[i] || effects[i].accessDependency !== accessDependency) {
        effects[i]?.cleanup?.();
        effects[i] = { accessDependency, cleanup: callback() };
      }
    },
  };
  const { useManagementLiveView } = await loadModule('hooks/useManagementLiveView.js', {
    react,
    '../api/managementLive': {
      loadManagementLiveView: async () => { if (failure) throw failure; return result; },
      subscribeToManagementLiveEvents: () => {
        subscriptions++;
        return () => { closed++; };
      },
    },
  }, { window: { setTimeout: () => 1, clearTimeout: () => {} } });
  const rerender = () => { stateIndex = 0; effectIndex = 0; return useManagementLiveView(); };
  let query = rerender();
  await query.retry();
  query = rerender();
  assert.equal(query.data, result);

  failure = Object.assign(new Error('Temporarily unavailable'), { status: 503 });
  await query.retry();
  query = rerender();
  assert.equal(query.isAccessDenied, false);
  assert.equal(query.data, result);
  assert.equal(closed, 0);

  failure = Object.assign(new Error('This action requires ADMINISTRATOR, ANALYST'), { status: 403, code: 'FORBIDDEN' });
  await query.retry();
  query = rerender();
  assert.equal(query.isAccessDenied, true);
  assert.equal(query.data, null);
  assert.equal(subscriptions, 1);
  assert.equal(closed, 1);
  for (const effect of effects) effect.cleanup?.();
});
