/*
 * Development-only operational simulation.
 *
 * The worker-facing exports keep the response shapes consumed by
 * WorkQueue.jsx. Internally, state is separated by station so worker and
 * management views can share one source of truth.
 */
import { loadStationSetup } from './stations';
import { tabletApiRequest } from './tablets';
import { buildApiUrl } from './http';

const SIMULATED_QUEUE_EVENT =
  'bar-system-simulated-queue-changed';
const SIMULATED_OPERATIONS_CHANNEL =
  'bar-system-simulated-operations';
const SIMULATION_STORAGE_KEY =
  'bar-system:mock-workqueue:v1';

const mockStations = [
  { id: 'station-coffee', type: 'COFFEE', name: 'Coffee' },
  { id: 'station-drinks', type: 'DRINKS', name: 'Cocktails' },
];

const mockEmployees = [
  {
    id: 'employee-peter',
    name: 'Peter',
    workSessionId: 'work-session-peter',
    sessionStartedAt: hoursAgoISO(5.5),
    stationId: 'station-coffee',
  },
  {
    id: 'employee-marc',
    name: 'Marc',
    workSessionId: 'work-session-marc',
    sessionStartedAt: hoursAgoISO(5),
    stationId: 'station-drinks',
  },
  {
    id: 'employee-anna',
    name: 'Anna',
    workSessionId: 'work-session-anna',
    sessionStartedAt: hoursAgoISO(2.5),
    stationId: null,
  },
];
let operationsChannel;


function adaptTicket(ticket) {
  if (!ticket) {
    return null;
  }

  const {
    items,
    lines,
    ...ticketFields
  } = ticket;

  return {
    ...ticketFields,

    items: (items ?? lines ?? []).map(
      (item) => ({
        ...item,
      }),
    ),
  };
}

function adaptActiveWork(activeWork) {
  if (!activeWork) {
    return null;
  }

  return {
    ...activeWork,

    ticket: adaptTicket(
      activeWork.ticket,
    ),
  };
}

function adaptQueueSnapshot(response) {
  const backendActiveWork =
    response.activeWork ??
    response.acceptedTicketWork ??
    null;

  return {
    queueRevision:
      response.queueRevision,

    activeWork:
      adaptActiveWork(
        backendActiveWork,
      ),

    ticketQueue:
      (response.ticketQueue ?? []).map(
        adaptTicket,
      ),
  };
}

function getOperationsChannel() {
  if (
    typeof window === 'undefined' ||
    !('BroadcastChannel' in window)
  ) {
    return null;
  }

  if (!operationsChannel) {
    operationsChannel = new window.BroadcastChannel(
      SIMULATED_OPERATIONS_CHANNEL,
    );
  }

  return operationsChannel;
}



function createClientGeneratedId() {
  const cryptoApi = globalThis.crypto;

  if (
    typeof cryptoApi?.randomUUID === 'function'
  ) {
    return cryptoApi.randomUUID();
  }

  if (
    typeof cryptoApi?.getRandomValues === 'function'
  ) {
    const bytes = new Uint8Array(16);
    cryptoApi.getRandomValues(bytes);

    bytes[6] = (bytes[6] & 0x0f) | 0x40;
    bytes[8] = (bytes[8] & 0x3f) | 0x80;

    const hex = Array.from(
      bytes,
      (byte) =>
        byte.toString(16).padStart(2, '0'),
    );

    return [
      hex.slice(0, 4).join(''),
      hex.slice(4, 6).join(''),
      hex.slice(6, 8).join(''),
      hex.slice(8, 10).join(''),
      hex.slice(10, 16).join(''),
    ].join('-');
  }

  return `${Date.now()}-${Math.random().toString(16).slice(2)}-${Math.random().toString(16).slice(2)}`;
}

function emitSimulatedOperationsChanged(
  reason,
  stationId = null,
  queueRevision = null,
) {
  const detail = {
    eventId: createClientGeneratedId(),
    type: 'operations-changed',
    reason,
    stationId,
    queueRevision,
  };

  window.dispatchEvent(
    new CustomEvent(SIMULATED_QUEUE_EVENT, { detail }),
  );
  getOperationsChannel()?.postMessage(detail);
}

function subscribeToSimulatedOperations({
  stationId = null,
  onChanged,
  onConnectionChange,
  onError,
}) {
  const seenEventIds = new Set();

  function receive(detail) {
    try {
      if (!detail || seenEventIds.has(detail.eventId)) {
        return;
      }

      seenEventIds.add(detail.eventId);

      if (
        stationId &&
        detail.stationId &&
        detail.stationId !== stationId
      ) {
        return;
      }

      onChanged?.(detail);
    } catch (error) {
      onError?.(error);
    }
  }

  function handleLocalEvent(event) {
    receive(event.detail);
  }

  function handleBroadcastMessage(event) {
    receive(event.data);
  }

  const channel = getOperationsChannel();

  window.addEventListener(
    SIMULATED_QUEUE_EVENT,
    handleLocalEvent,
  );
  channel?.addEventListener('message', handleBroadcastMessage);
  onConnectionChange?.(true);

  return () => {
    window.removeEventListener(
      SIMULATED_QUEUE_EVENT,
      handleLocalEvent,
    );
    channel?.removeEventListener(
      'message',
      handleBroadcastMessage,
    );
    onConnectionChange?.(false);
  };
}

export function subscribeToStationEvents({
  stationId,
  onQueueChanged,
  onConnectionChange,
  onError,
}) {
  const eventSource = new EventSource(
    buildApiUrl(
      `/api/stations/${encodeURIComponent(
        stationId,
      )}/events`,
    ),
    {
      withCredentials: true,
    },
  );

  function handleOpen() {
    onConnectionChange?.(true);
  }

  function handleQueueEvent(event) {
    try {
      const parsedEvent = JSON.parse(event.data);

      if (
        parsedEvent.stationId &&
        parsedEvent.stationId !== stationId
      ) {
        return;
      }

      onQueueChanged?.(parsedEvent);
    } catch (error) {
      onError?.(
        new Error(
          'Could not read a live queue update.',
          { cause: error },
        ),
      );
    }
  }

  function handleConnectionError() {
    onConnectionChange?.(false);
  }

  eventSource.addEventListener('open', handleOpen);
  eventSource.addEventListener('message', handleQueueEvent);
  eventSource.addEventListener(
    'operations-changed',
    handleQueueEvent,
  );
  eventSource.addEventListener(
    'error',
    handleConnectionError,
  );

  return () => {
    eventSource.removeEventListener('open', handleOpen);
    eventSource.removeEventListener('message', handleQueueEvent);
    eventSource.removeEventListener(
      'operations-changed',
      handleQueueEvent,
    );
    eventSource.removeEventListener(
      'error',
      handleConnectionError,
    );

    eventSource.close();
    onConnectionChange?.(false);
  };
}

// Simulation-only bridge used by src/api/managementLive.js.
export function subscribeToOperationalEvents({
  onChanged,
  onConnectionChange,
  onError,
}) {
  return subscribeToSimulatedOperations({
    onChanged,
    onConnectionChange,
    onError,
  });
}

function getConfiguredStation() {
  return mockStations[0];
}

function getEmployee(employeeId) {
  return mockEmployees.find(
    (employee) => employee.id === employeeId,
  );
}

const initialCoffeeQueue = [
  {
    id: '1042',
    version: 1,
    state: 'NEW',
    tableRef: 'Table 7',
    stationAvailableAt: minutesAgoISO(4),
    items: [
      {
        id: 'item-112',
        qty: 2,
        name: 'Cappuccino',
        modifiers: 'oat milk, extra hot',
      },
      {
        id: 'item-114',
        qty: 1,
        name: 'Espresso',
        modifiers: 'no sugar',
      },
    ],
  },
  {
    id: '1043',
    version: 1,
    state: 'NEW',
    tableRef: 'Table 18',
    stationAvailableAt: minutesAgoISO(2),
    items: [
      {
        id: 'item-115',
        qty: 3,
        name: 'Espresso',
        modifiers: 'small cup filled up',
      },
      {
        id: 'item-116',
        qty: 1,
        name: 'Macchiato',
        modifiers: 'add cinnamon',
      },
    ],
  },
  {
    id: '1044',
    version: 1,
    state: 'NEW',
    tableRef: 'Table 2',
    stationAvailableAt: minutesAgoISO(1),
    items: [
      {
        id: 'item-117',
        qty: 7,
        name: 'Cappuccino',
        modifiers: 'extra hot',
      },
    ],
  },
];

const initialDrinksQueue = [
  {
    id: '2042',
    version: 1,
    state: 'NEW',
    tableRef: 'Table 11',
    stationAvailableAt: minutesAgoISO(6),
    items: [
      {
        id: 'item-212',
        qty: 2,
        name: 'Mojito',
        modifiers: 'one without sugar',
      },
      {
        id: 'item-213',
        qty: 1,
        name: 'Sparkling Water',
        modifiers: '',
      },
    ],
  },
  {
    id: '2043',
    version: 1,
    state: 'NEW',
    tableRef: 'Table 4',
    stationAvailableAt: minutesAgoISO(3),
    items: [
      {
        id: 'item-214',
        qty: 2,
        name: 'Gin and Tonic',
        modifiers: 'extra lime',
      },
    ],
  },
];

function createCompletedWork({
  id,
  stationId,
  employeeId,
  tableRef,
  finishedMinutesAgo,
  preparationMinutes,
  items,
}) {
  const employee = getEmployee(employeeId);
  const finishedAt = minutesAgoISO(finishedMinutesAgo);
  const acceptedAt = new Date(
    new Date(finishedAt).getTime() -
      preparationMinutes * 60_000,
  ).toISOString();
  const stationAvailableAt = new Date(
    new Date(acceptedAt).getTime() - 2 * 60_000,
  ).toISOString();

  return {
    stationId,
    ticket: {
      id,
      version: 3,
      state: 'COMPLETED',
      tableRef,
      stationAvailableAt,
      items,
    },
    responsibleEmployee: {
      id: employee.id,
      name: employee.name,
    },
    workSessionId: employee.workSessionId,
    acceptedAt,
    finishedAt,
  };
}

function createSeedHistory() {
  return {
    'station-coffee': [
      createCompletedWork({
        id: '1037', stationId: 'station-coffee',
        employeeId: 'employee-peter', tableRef: 'Table 3',
        finishedMinutesAgo: 62, preparationMinutes: 5,
        items: [{ id: 'item-101', qty: 2, name: 'Cappuccino', modifiers: '' }],
      }),
      createCompletedWork({
        id: '1038', stationId: 'station-coffee',
        employeeId: 'employee-anna', tableRef: 'Table 9',
        finishedMinutesAgo: 44, preparationMinutes: 4,
        items: [{ id: 'item-102', qty: 3, name: 'Espresso', modifiers: '' }],
      }),
      createCompletedWork({
        id: '1039', stationId: 'station-coffee',
        employeeId: 'employee-peter', tableRef: 'Table 12',
        finishedMinutesAgo: 27, preparationMinutes: 6,
        items: [
          { id: 'item-103', qty: 1, name: 'Macchiato', modifiers: 'cinnamon' },
          { id: 'item-104', qty: 1, name: 'Espresso', modifiers: '' },
        ],
      }),
      createCompletedWork({
        id: '1019', stationId: 'station-coffee',
        employeeId: 'employee-peter', tableRef: 'Table 2',
        finishedMinutesAgo: 2 * 24 * 60, preparationMinutes: 5,
        items: [{ id: 'item-080', qty: 2, name: 'Cappuccino', modifiers: '' }],
      }),
    ],
    'station-drinks': [
      createCompletedWork({
        id: '2037', stationId: 'station-drinks',
        employeeId: 'employee-marc', tableRef: 'Table 6',
        finishedMinutesAgo: 71, preparationMinutes: 8,
        items: [{ id: 'item-201', qty: 2, name: 'Mojito', modifiers: '' }],
      }),
      createCompletedWork({
        id: '2038', stationId: 'station-drinks',
        employeeId: 'employee-marc', tableRef: 'Table 14',
        finishedMinutesAgo: 38, preparationMinutes: 7,
        items: [
          { id: 'item-202', qty: 2, name: 'Gin and Tonic', modifiers: '' },
          { id: 'item-203', qty: 1, name: 'Cola', modifiers: '' },
        ],
      }),
      createCompletedWork({
        id: '2021', stationId: 'station-drinks',
        employeeId: 'employee-anna', tableRef: 'Table 5',
        finishedMinutesAgo: 3 * 24 * 60, preparationMinutes: 6,
        items: [{ id: 'item-180', qty: 3, name: 'Wine', modifiers: '' }],
      }),
    ],
  };
}

function cloneData(data) {
  return JSON.parse(JSON.stringify(data));
}

function createInitialOperationalState() {
  const seedHistory = createSeedHistory();

  return {
    schemaVersion: 3,
    currentBusinessWindow: {
      startedAt: hoursAgoISO(8),
      endsAt: hoursFromNowISO(2),
    },
    workSessions: mockEmployees.map((employee) => ({
      id: employee.workSessionId,
      employee: { id: employee.id, name: employee.name },
      startedAt: employee.sessionStartedAt,
      stationId: employee.stationId,
      isOpen: true,
    })),
    stationStates: {
      'station-coffee': {
        queueRevision: 1,
        defaultWorkerId: 'employee-peter',
        ticketQueue: cloneData(initialCoffeeQueue),
        activeWork: null,
        completedHistory: seedHistory['station-coffee'],
      },
      'station-drinks': {
        queueRevision: 1,
        defaultWorkerId: 'employee-marc',
        ticketQueue: cloneData(initialDrinksQueue),
        activeWork: null,
        completedHistory: seedHistory['station-drinks'],
      },
    },
  };
}

function saveSimulatedState(state) {
  localStorage.setItem(
    SIMULATION_STORAGE_KEY,
    JSON.stringify(state),
  );
}

function hasValidStationState(stationState) {
  return (
    stationState &&
    Array.isArray(stationState.ticketQueue) &&
    Object.prototype.hasOwnProperty.call(
      stationState,
      'activeWork',
    ) &&
    Array.isArray(stationState.completedHistory)
  );
}

function migrateLegacyState(savedState) {
  if (
    !Array.isArray(savedState?.ticketQueue) ||
    !Object.prototype.hasOwnProperty.call(
      savedState ?? {},
      'activeWork',
    )
  ) {
    return null;
  }

  const migratedState = createInitialOperationalState();
  const stationId = getConfiguredStation().id;
  const stationState = migratedState.stationStates[stationId];

  stationState.ticketQueue = cloneData(savedState.ticketQueue);
  stationState.activeWork = savedState.activeWork
    ? { ...cloneData(savedState.activeWork), stationId }
    : null;
  stationState.queueRevision = 1;

  return migratedState;
}

function normalizeCurrentState(savedState) {
  if (savedState?.schemaVersion === 2) {
    savedState.schemaVersion = 3;
    savedState.currentBusinessWindow = {
      startedAt:
        savedState.businessDayStartedAt ?? hoursAgoISO(8),
      endsAt: hoursFromNowISO(2),
    };
    delete savedState.businessDayStartedAt;
  }

  if (
    savedState?.schemaVersion !== 3 ||
    !savedState.stationStates ||
    !Array.isArray(savedState.workSessions) ||
    !savedState.currentBusinessWindow
  ) {
    return null;
  }

  const initialState = createInitialOperationalState();

  for (const station of mockStations) {
    if (!hasValidStationState(savedState.stationStates[station.id])) {
      savedState.stationStates[station.id] =
        initialState.stationStates[station.id];
    } else if (
      !Number.isInteger(
        savedState.stationStates[station.id].queueRevision,
      )
    ) {
      savedState.stationStates[station.id].queueRevision = 1;
    }
  }

  return savedState;
}

function readSimulatedState() {
  const savedText = localStorage.getItem(SIMULATION_STORAGE_KEY);

  if (!savedText) {
    const initialState = createInitialOperationalState();
    saveSimulatedState(initialState);
    return initialState;
  }

  try {
    const savedState = JSON.parse(savedText);
    const normalizedState =
      normalizeCurrentState(savedState) ??
      migrateLegacyState(savedState);

    if (!normalizedState) {
      throw new Error('Invalid simulated state.');
    }

    saveSimulatedState(normalizedState);
    return normalizedState;
  } catch {
    const initialState = createInitialOperationalState();
    saveSimulatedState(initialState);
    return initialState;
  }
}

export async function loadWorkQueue(
  stationId = null,
) {
  let resolvedStationId = stationId;

  if (!resolvedStationId) {
    const stationSetup =
      await loadStationSetup();

    resolvedStationId =
      stationSetup.selectedStationId;
  }

  if (!resolvedStationId) {
    throw new Error(
      'This tablet has no selected station.',
    );
  }

  const response =
    await tabletApiRequest(
      `/api/stations/${encodeURIComponent(
        resolvedStationId,
      )}/tickets`,
    );

  return {
    station: response.station,
    tablet: response.tablet,

    quickSwitchCandidates:
      response.quickSwitchCandidates ?? [],

    ...adaptQueueSnapshot(response),
  };
}

export async function acceptNextTicket(
  stationId,
  ticket,
  employee,
) {
  const response =
    await tabletApiRequest(
      `/api/stations/${encodeURIComponent(
        stationId,
      )}/tickets/next/accept`,
      {
        method: 'POST',

        headers: {
          'Idempotency-Key':
            createClientGeneratedId(),
        },

        body: {
          expectedTicketId: ticket.id,
          expectedVersion:
            ticket.version,
          actingEmployeeId:
            employee.id,
        },
      },
    );

  return adaptQueueSnapshot(response);
}

export async function finishTicket(
  activeWork,
) {
  await tabletApiRequest(
    `/api/tickets/${encodeURIComponent(
      activeWork.ticket.id,
    )}/complete`,
    {
      method: 'PATCH',

      headers: {
        'Idempotency-Key':
          createClientGeneratedId(),
      },

      body: {
        expectedVersion:
          activeWork.ticket.version,

        expectedResponsibleEmployeeId:
          activeWork.responsibleEmployee.id,
      },
    },
  );
}

// Simulation-only snapshot consumed by the management API adapter.
export function readSimulatedOperationsSnapshot() {
  return cloneData({
    stations: mockStations,
    ...readSimulatedState(),
  });
}

export function resetSimulatedWorkQueue() {
  localStorage.removeItem(SIMULATION_STORAGE_KEY);
  emitSimulatedOperationsChanged('QUEUE_RESET');
}

function minutesAgoISO(minutes) {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function hoursAgoISO(hours) {
  return minutesAgoISO(hours * 60);
}

function hoursFromNowISO(hours) {
  return new Date(Date.now() + hours * 60 * 60_000).toISOString();
}

/*
 * Reset from the browser console when testing:
 * const { resetSimulatedWorkQueue } =
 *   await import('/src/api/tickets.js');
 * resetSimulatedWorkQueue();
 * window.location.reload();
 */

