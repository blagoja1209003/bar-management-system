export class SimulationError extends Error {
  constructor(status, code, message) {
    super(message);
    this.name = 'SimulationError';
    this.status = status;
    this.code = code;
  }
}

const station = {
  id: 'station-coffee',
  name: 'Coffee',
};

const employees = [
  { id: 'employee-peter', name: 'Peter' },
  { id: 'employee-marc', name: 'Marc' },
  { id: 'employee-anna', name: 'Anna' },
];

const tablet = {
  id: 'tablet-1',
  name: 'Coffee tablet 1',
  connectivity: 'ACTIVE',
  defaultWorker: employees[0],
};

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function minutesAgo(minutes) {
  return new Date(Date.now() - minutes * 60_000).toISOString();
}

function createInitialQueue() {
  return [
    {
      id: '1042',
      externalOrderId: 'POS-1042',
      version: 1,
      state: 'NEW',
      tableRef: 'Table 7',
      createdAt: minutesAgo(4),
      items: [
        {
          id: 'item-112',
          qty: 2,
          name: 'Cappuccino',
          modifiers: 'Oat milk, extra hot',
        },
        {
          id: 'item-114',
          qty: 1,
          name: 'Espresso',
          modifiers: 'No sugar',
        },
      ],
    },
    {
      id: '1043',
      externalOrderId: 'POS-1043',
      version: 1,
      state: 'NEW',
      tableRef: 'Table 18',
      createdAt: minutesAgo(2),
      items: [
        {
          id: 'item-115',
          qty: 3,
          name: 'Espresso',
          modifiers: 'Small cup filled up',
        },
        {
          id: 'item-116',
          qty: 1,
          name: 'Macchiato',
          modifiers: 'Add cinnamon',
        },
      ],
    },
    {
      id: '1044',
      externalOrderId: 'POS-1044',
      version: 1,
      state: 'NEW',
      tableRef: 'Table 2',
      createdAt: minutesAgo(1),
      items: [
        {
          id: 'item-117',
          qty: 7,
          name: 'Cappuccino',
          modifiers: 'Extra hot',
        },
      ],
    },
  ];
}

function createInitialState() {
  return {
    ticketQueue: createInitialQueue(),
    activeWork: null,
    completedTickets: [],
    nextTicketNumber: 1045,
    nextItemNumber: 118,
  };
}

let state = createInitialState();

function presentTicket(ticket) {
  const ageMinutes = Math.max(
    0,
    Math.floor((Date.now() - new Date(ticket.createdAt).getTime()) / 60_000),
  );

  return {
    ...clone(ticket),
    ageMinutes,
  };
}

function presentActiveWork(activeWork) {
  if (!activeWork) {
    return null;
  }

  return {
    ...clone(activeWork),
    ticket: presentTicket(activeWork.ticket),
  };
}

export function getWorkQueueSnapshot() {
  return {
    station: clone(station),
    tablet: clone(tablet),
    ticketQueue: state.ticketQueue.map(presentTicket),
    activeWork: presentActiveWork(state.activeWork),
    quickSwitchCandidates: clone(employees.slice(1)),
  };
}

export function acceptNextTicket({
  expectedTicketId,
  expectedVersion,
  actingEmployeeId,
}) {
  if (state.activeWork) {
    throw new SimulationError(
      409,
      'STATION_BUSY',
      'This station already has active work.',
    );
  }

  const nextTicket = state.ticketQueue[0];

  if (!nextTicket) {
    throw new SimulationError(
      409,
      'QUEUE_EMPTY',
      'There are no tickets available.',
    );
  }

  if (
    nextTicket.id !== String(expectedTicketId) ||
    nextTicket.version !== Number(expectedVersion)
  ) {
    throw new SimulationError(
      409,
      'QUEUE_CHANGED',
      'The queue changed. Reload it and try again.',
    );
  }

  const actingEmployee = employees.find(
    (employee) => employee.id === actingEmployeeId,
  );

  if (!actingEmployee) {
    throw new SimulationError(
      403,
      'EMPLOYEE_NOT_ELIGIBLE',
      'The selected employee cannot accept work at this station.',
    );
  }

  const acceptedTicket = {
    ...state.ticketQueue.shift(),
    state: 'ACCEPTED',
    version: nextTicket.version + 1,
  };

  state.activeWork = {
    ticket: acceptedTicket,
    responsibleEmployee: clone(actingEmployee),
    assignedAt: new Date().toISOString(),
  };

  return presentActiveWork(state.activeWork);
}

export function finishActiveTicket(
  ticketId,
  { expectedVersion, expectedResponsibleEmployeeId },
) {
  if (!state.activeWork) {
    throw new SimulationError(
      409,
      'NO_ACTIVE_WORK',
      'There is no active ticket to finish.',
    );
  }

  const activeTicket = state.activeWork.ticket;
  const responsibleEmployee = state.activeWork.responsibleEmployee;

  if (activeTicket.id !== String(ticketId)) {
    throw new SimulationError(
      409,
      'ACTIVE_TICKET_CHANGED',
      'The active ticket changed. Reload the queue.',
    );
  }

  if (activeTicket.version !== Number(expectedVersion)) {
    throw new SimulationError(
      409,
      'VERSION_CHANGED',
      'The ticket version changed. Reload the queue.',
    );
  }

  if (responsibleEmployee.id !== expectedResponsibleEmployeeId) {
    throw new SimulationError(
      403,
      'RESPONSIBILITY_CHANGED',
      'The responsible employee changed. Reload the queue.',
    );
  }

  const finishedAt = new Date().toISOString();
  const finishedWork = {
    ...state.activeWork,
    ticket: {
      ...activeTicket,
      state: 'COMPLETED',
      version: activeTicket.version + 1,
    },
    finishedAt,
  };

  state.completedTickets.unshift(finishedWork);
  state.activeWork = null;

  return {
    finishedWork: presentActiveWork(finishedWork),
    finishedAt,
  };
}

export function createSimulatedOrder({
  externalOrderId,
  tableRef,
  items,
}) {
  if (typeof tableRef !== 'string' || !tableRef.trim()) {
    throw new SimulationError(
      400,
      'INVALID_TABLE',
      'A table reference is required.',
    );
  }

  if (!Array.isArray(items) || items.length === 0) {
    throw new SimulationError(
      400,
      'INVALID_ITEMS',
      'At least one order item is required.',
    );
  }

  const normalizedItems = items.map((item) => {
    const qty = Number(item.qty);

    if (typeof item.name !== 'string' || !item.name.trim()) {
      throw new SimulationError(
        400,
        'INVALID_ITEM_NAME',
        'Every item requires a name.',
      );
    }

    if (!Number.isInteger(qty) || qty < 1 || qty > 99) {
      throw new SimulationError(
        400,
        'INVALID_QUANTITY',
        'Item quantity must be a whole number from 1 to 99.',
      );
    }

    const normalizedItem = {
      id: `item-${state.nextItemNumber}`,
      qty,
      name: item.name.trim(),
      modifiers:
        typeof item.modifiers === 'string'
          ? item.modifiers.trim()
          : '',
    };

    state.nextItemNumber += 1;
    return normalizedItem;
  });

  const ticketNumber = state.nextTicketNumber;
  state.nextTicketNumber += 1;

  const ticket = {
    id: String(ticketNumber),
    externalOrderId:
      typeof externalOrderId === 'string' && externalOrderId.trim()
        ? externalOrderId.trim()
        : `SIM-${ticketNumber}`,
    version: 1,
    state: 'NEW',
    tableRef: tableRef.trim(),
    createdAt: new Date().toISOString(),
    items: normalizedItems,
  };

  state.ticketQueue.push(ticket);
  return presentTicket(ticket);
}

export function getDevelopmentState() {
  return {
    station: clone(station),
    queueLength: state.ticketQueue.length,
    ticketQueue: state.ticketQueue.map(presentTicket),
    activeWork: presentActiveWork(state.activeWork),
    completedTickets: state.completedTickets.map(presentActiveWork),
  };
}

export function resetSimulation() {
  state = createInitialState();
  return getDevelopmentState();
}

