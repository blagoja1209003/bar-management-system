import {
  getBusinessDateForTimestamp,
  normalizeAnalyticsDateFilters,
  resolveAnalyticsDateRange,
} from './AnalyticsDateRangeFunctions.js';

/*
============================================================
FUNKCII ZA MANAGEMENT LIVE VIEW
============================================================

Ovde `snapshot` znaci eden celosen momentalen pogled na rabotata vo barot.
Funkciite od nego gi vadat samo polinjata sto management ekranot gi koristi.

Najmaliot korisen snapshot izgleda vaka:
{
  currentBusinessWindow: {
    startedAt: '2026-08-16T14:00:00.000Z',
    endsAt: '2026-08-17T00:00:00.000Z'
  },

  stations: [
    { id: 'station-coffee', type: 'COFFEE', name: 'Coffee' }
  ],

  workSessions: [
    {
      isOpen: true,
      startedAt: '2026-08-16T14:00:00.000Z',
      stationId: 'station-coffee', // null dodeka workerot nema izbrano station
      employee: { id: 'employee-peter', name: 'Peter' }
    }
  ],

  stationStates: {
    'station-coffee': {
      defaultWorkerId: 'employee-peter',
      ticketQueue: [{ id: 'ticket-103' }],
      activeWork: {
        ticket: {
          id: 'ticket-102',
          tableRef: 'Table 4',
          stationAvailableAt: '2026-08-16T15:00:00.000Z',
          items: [{ qty: 2, name: 'Espresso' }]
        },
        responsibleEmployee: { id: 'employee-peter', name: 'Peter' }
      },
      completedHistory: [completedWorkObject]
    }
  }
}

Eden `completedWorkObject` izgleda vaka:
{
  stationId: 'station-coffee',
  acceptedAt: '2026-08-16T15:00:00.000Z',
  finishedAt: '2026-08-16T15:04:00.000Z',
  responsibleEmployee: { id: 'employee-peter', name: 'Peter' },
  ticket: {
    id: 'ticket-101',
    tableRef: 'Table 7',
    stationAvailableAt: '2026-08-16T14:58:00.000Z',
    items: [{ qty: 2, name: 'Cappuccino' }]
  }
}

`currentBusinessWindow` e tekovniot period vo koj barot raboti. startedAt e
pocetokot, a endsAt e krajot. Live statistikata broi samo tiketi so
finishedAt vo toj interval. Granicata e startedAt <= finishedAt < endsAt.

Vo produkcija backendot ja generira ovaa granica od ESTABLISHMENT opensAt,
closesAt i timeZone. Frontendot ne mora da ja dobiva. Backendot filtrira vo
PostgreSQL i go prakja samo gotovoto rezime: summary, stations i employees.
Golemiot snapshot e samo prakticen input za simulacijata i ovie test funkcii.
*/

const MINUTE_MS = 60_000;

/* 1. ZAEDNICKI MALI POMOSNI FUNKCII */

function itemUnits(items = []) {
  return items.reduce((total, item) => {
    const quantity = Number(item.qty ?? item.quantity);
    return total + (Number.isFinite(quantity) && quantity > 0 ? quantity : 0);
  }, 0);
}

function durationMinutes(startedAt, endedAt) {
  const start = new Date(startedAt).getTime();
  const end = new Date(endedAt).getTime();
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return null;
  return Math.round((end - start) / MINUTE_MS);
}

function median(values) {
  const sorted = values.map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length === 0) return null;
  const middle = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? sorted[middle]
    : (sorted[middle - 1] + sorted[middle]) / 2;
}

function allCompletedWork(snapshot) {
  if (Array.isArray(snapshot.completedWork)) return snapshot.completedWork;
  return Object.values(snapshot.stationStates ?? {})
    .flatMap((state) => state.completedHistory ?? []);
}

function completedWithin(workRows, currentBusinessWindow) {
  const start = new Date(currentBusinessWindow?.startedAt).getTime();
  const end = new Date(currentBusinessWindow?.endsAt).getTime();

  if (Number.isNaN(start) || Number.isNaN(end) || end <= start) {
    throw new Error('Invalid current business window.');
  }

  return workRows.filter((work) => {
    const finishedAt = new Date(work.finishedAt).getTime();
    return Number.isFinite(finishedAt) && finishedAt >= start && finishedAt < end;
  });
}

function findActiveWork(snapshot, employeeId) {
  for (const state of Object.values(snapshot.stationStates ?? {})) {
    if (state.activeWork?.responsibleEmployee?.id === employeeId) {
      return state.activeWork;
    }
  }
  return null;
}

/* 2. LIVE STATION SUMMARY */

/*
VLEZ: activeWork objekt od stationStates, ili null.
IZLEZ: { id, responsibleEmployee: { name } }, ili null.
Namerno gi trgame items, timestamps i interni IDs bidejki station kartickata
ne gi prikazuva.
*/
export function buildActiveTicketSummary(activeWork) {
  if (!activeWork?.ticket?.id || !activeWork?.responsibleEmployee?.name) return null;
  return {
    id: activeWork.ticket.id,
    responsibleEmployee: { name: activeWork.responsibleEmployee.name },
  };
}

/*
GLAVNA POMOSNA FUNKCIJA ZA LIVE STATION KARTICKITE.

VLEZ:
- stations: [{ id, type, name }]
- stationStates: objekt indeksiran po station ID, kako vo snapshot primerot
- workSessions: session lista od snapshotot
- completedWork: lista od completedWorkObject redovi za tekovnata smena

IZLEZ: po edna karticka za station:
[{ id, type, name, designatedWorker: { name } | null,
   completedItemUnits, waitingTicketCount, inProgressTicketCount,
   activeTicket }]
`completedItemUnits` e zbir na qty od items, ne broj na tiketi.
*/
export function buildLiveStationSummaries(
  stations,
  stationStates,
  workSessions,
  completedWork,
) {
  return stations.map((station) => {
    const state = stationStates[station.id] ?? {};
    const designatedSession = workSessions.find(
      (session) => session.isOpen && session.employee?.id === state.defaultWorkerId,
    );
    const stationHistory = completedWork.filter((work) => work.stationId === station.id);
    return {
      id: station.id,
      type: station.type,
      name: station.name,
      designatedWorker: designatedSession
        ? { name: designatedSession.employee.name }
        : null,
      completedItemUnits: stationHistory.reduce(
        (total, work) => total + itemUnits(work.ticket?.items),
        0,
      ),
      waitingTicketCount: state.ticketQueue?.length ?? 0,
      inProgressTicketCount: state.activeWork ? 1 : 0,
      activeTicket: buildActiveTicketSummary(state.activeWork),
    };
  });
}

/* 3. ON-SHIFT EMPLOYEE SUMMARY */

/*
GLAVNA POMOSNA FUNKCIJA ZA ON-SHIFT EMPLOYEE KARTICKITE.

VLEZ:
- snapshot vo formata od vrvot
- completedWork: optional lista. Ako ne ja pratime, se cita od snapshotot.

IZLEZ:
[{ id, name, sessionStartedAt, station: { name } | null,
   currentTicket: { id } | null, completedTicketCount,
   completedItemUnits, medianPreparationMinutes }]
Samo isOpen sessions se prikazuvaat. Ako stationId e null, station e null
i frontendot prikazuva Unassigned.
*/
export function buildOnShiftEmployeeSummaries(
  snapshot,
  completedWork = allCompletedWork(snapshot),
) {
  return (snapshot.workSessions ?? [])
    .filter((session) => session.isOpen)
    .map((session) => {
      const employeeHistory = completedWork.filter(
        (work) =>
          work.responsibleEmployee?.id === session.employee?.id &&
          new Date(work.finishedAt).getTime() >= new Date(session.startedAt).getTime(),
      );
      const station = (snapshot.stations ?? [])
        .find((candidate) => candidate.id === session.stationId);
      const activeWork = findActiveWork(snapshot, session.employee.id);
      return {
        id: session.employee.id,
        name: session.employee.name,
        sessionStartedAt: session.startedAt,
        station: station ? { name: station.name } : null,
        currentTicket: activeWork ? { id: activeWork.ticket.id } : null,
        completedTicketCount: employeeHistory.length,
        completedItemUnits: employeeHistory.reduce(
          (total, work) => total + itemUnits(work.ticket?.items),
          0,
        ),
        medianPreparationMinutes: median(
          employeeHistory
            .map((work) => durationMinutes(work.acceptedAt, work.finishedAt))
            .filter((value) => value !== null),
        ),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

/* 4. KOMPLETEN LIVE-VIEW ODGOVOR */

/*
GLAVNA FUNKCIJA ZA CEL MANAGEMENT LIVE VIEW.

VLEZ: snapshot vo tocnata forma objasneta na vrvot.

IZLEZ:
{
  summary: { registeredStationCount, onShiftEmployeeCount,
             waitingTicketCount },
  stations: [...],
  employees: [...]
}
currentBusinessWindow ne se vrakja vo minimalniot response. Se koristi samo
vnatre za completed statistikata da go opfati tekovniot business window.
*/
export function buildManagementLiveViewResponse(snapshot) {
  const history = completedWithin(
    allCompletedWork(snapshot),
    snapshot.currentBusinessWindow,
  );
  const stations = buildLiveStationSummaries(
    snapshot.stations ?? [],
    snapshot.stationStates ?? {},
    snapshot.workSessions ?? [],
    history,
  );
  const employees = buildOnShiftEmployeeSummaries(snapshot, history);
  return {
    summary: {
      registeredStationCount: stations.length,
      onShiftEmployeeCount: employees.length,
      waitingTicketCount: stations.reduce(
        (total, station) => total + station.waitingTicketCount,
        0,
      ),
    },
    stations,
    employees,
  };
}

/* 5. READ-ONLY TICKET HISTORY */

/*
VLEZ: snapshot.
IZLEZ:
{
  stations: [{ id, name }],
  employees: [{ id, name }]
}
Ova se options za station i employee filter dropdown-ite vo ticket history.
Employee sto nema otvorena session, no postoi vo history, sepak e dodaden.
*/
export function buildTicketHistoryFilterOptions(snapshot) {
  const employees = new Map();
  for (const session of snapshot.workSessions ?? []) {
    if (session.employee?.id && session.employee?.name) {
      employees.set(session.employee.id, {
        id: session.employee.id,
        name: session.employee.name,
      });
    }
  }
  for (const work of allCompletedWork(snapshot)) {
    if (work.responsibleEmployee?.id && work.responsibleEmployee?.name) {
      employees.set(work.responsibleEmployee.id, {
        id: work.responsibleEmployee.id,
        name: work.responsibleEmployee.name,
      });
    }
  }
  return {
    stations: (snapshot.stations ?? []).map((station) => ({
      id: station.id,
      name: station.name,
    })),
    employees: [...employees.values()].sort((a, b) => a.name.localeCompare(b.name)),
  };
}

function createHistoryPeriodMatcher(
  filters,
  currentBusinessWindow,
  { now, timeZone, businessDayCutoff },
) {
  if (filters.datePreset === 'current-business-day') {
    const from = new Date(currentBusinessWindow?.startedAt).getTime();
    const to = new Date(currentBusinessWindow?.endsAt).getTime();

    if (Number.isNaN(from) || Number.isNaN(to) || to <= from) {
      throw new Error('Invalid current business window.');
    }

    return (finishedAt) => {
      const completedAt = new Date(finishedAt).getTime();
      return completedAt >= from && completedAt < Math.min(now + 1, to);
    };
  }

  const range = resolveAnalyticsDateRange(filters, {
    now,
    timeZone,
    businessDayCutoff,
    defaultDatePreset: 'last-7-days',
    supportedDatePresets: ['last-7-days', 'last-30-days'],
  });

  return (finishedAt) => {
    const businessDate = getBusinessDateForTimestamp(finishedAt, {
      timeZone,
      businessDayCutoff,
    });

    return businessDate >= range.fromDate && businessDate <= range.toDate;
  };
}

/*
GLAVNA FUNKCIJA ZA READ-ONLY TICKET HISTORY.

VLEZ:
- snapshot
- filters, na primer:
  {
    datePreset: 'current-business-day' | 'last-7-days' | 'last-30-days',
    fromDate: '',             // za custom period: '2026-08-01'
    toDate: '',               // za custom period: '2026-08-07'
    stationId: 'all' | 'station-coffee',
    employeeId: 'all' | 'employee-peter',
    page: 1,
    pageSize: 10
  }
- tret argument: { timeZone: 'Europe/Skopje', now: Date.now() }
  `now` postoi za testot da moze da zamrzne vreme; vo produkcija e tekovno.

Pred filtriranje datumite se normaliziraat. Custom fromDate/toDate go trgaat
datePreset, a presetot se pretvora vo konkretni business datumi.

IZLEZ:
{
  timeZone,
  pagination: { page, totalItems, totalPages },
  items: [{ id, tableRef, station: { id, name },
            responsibleEmployee: { name }, itemUnits, itemSummary,
            completedAt, waitingMinutes, preparationMinutes }]
}
Ova e read-only odgovor bez workflow state i interni audit polinja.
*/
export function buildCompletedTicketHistoryResponse(
  snapshot,
  filters = {},
  {
    timeZone = 'Europe/Skopje',
    businessDayCutoff = '04:00',
    now = Date.now(),
  } = {},
) {
  const normalized = normalizeAnalyticsDateFilters({
    datePreset: filters.datePreset ?? 'current-business-day',
    fromDate: filters.fromDate ?? '',
    toDate: filters.toDate ?? '',
    stationId: filters.stationId ?? 'all',
    employeeId: filters.employeeId ?? 'all',
    page: Math.max(1, Number(filters.page) || 1),
    pageSize: Math.min(25, Math.max(5, Number(filters.pageSize) || 10)),
  }, {
    defaultDatePreset: 'current-business-day',
    supportedDatePresets: [
      'current-business-day',
      'last-7-days',
      'last-30-days',
    ],
  });
  const matchesHistoryPeriod = createHistoryPeriodMatcher(
    normalized,
    snapshot.currentBusinessWindow,
    { now, timeZone, businessDayCutoff },
  );

  const stations = new Map((snapshot.stations ?? []).map((station) => [station.id, station]));
  const history = allCompletedWork(snapshot)
    .filter((work) => {
      return matchesHistoryPeriod(work.finishedAt);
    })
    .filter((work) => normalized.stationId === 'all' || work.stationId === normalized.stationId)
    .filter((work) => normalized.employeeId === 'all' || work.responsibleEmployee?.id === normalized.employeeId)
    .sort((a, b) => new Date(b.finishedAt).getTime() - new Date(a.finishedAt).getTime());
  const totalItems = history.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / normalized.pageSize));
  const page = Math.min(normalized.page, totalPages);
  const start = (page - 1) * normalized.pageSize;
  const items = history.slice(start, start + normalized.pageSize).map((work) => {
    const station = stations.get(work.stationId);
    if (!station) throw new Error(`Unknown station: ${work.stationId}`);
    return {
      id: work.ticket.id,
      tableRef: work.ticket.tableRef,
      station: { id: station.id, name: station.name },
      responsibleEmployee: { name: work.responsibleEmployee.name },
      itemUnits: itemUnits(work.ticket.items),
      itemSummary: work.ticket.items
        .map((item) => `${item.qty ?? item.quantity}× ${item.name}`)
        .join(', '),
      completedAt: work.finishedAt,
      waitingMinutes: durationMinutes(work.ticket.stationAvailableAt, work.acceptedAt),
      preparationMinutes: durationMinutes(work.acceptedAt, work.finishedAt),
    };
  });
  return {
    timeZone,
    pagination: { page, totalItems, totalPages },
    items,
  };
}

/* 6. MALI MOCK PRIMERI I RACNI PROVERKI */

export const mockLiveSnapshot = {
  currentBusinessWindow: {
    startedAt: '2026-08-16T14:00:00Z',
    endsAt: '2026-08-17T00:00:00Z',
  },
  stations: [
    { id: 'station-coffee', type: 'COFFEE', name: 'Coffee' },
    { id: 'station-cocktails', type: 'COCKTAILS', name: 'Cocktails' },
  ],
  workSessions: [
    { isOpen: true, startedAt: '2026-08-16T14:00:00Z', stationId: 'station-coffee', employee: { id: 'employee-peter', name: 'Peter' } },
    { isOpen: true, startedAt: '2026-08-16T14:10:00Z', stationId: null, employee: { id: 'employee-anna', name: 'Anna' } },
  ],
  stationStates: {
    'station-coffee': {
      defaultWorkerId: 'employee-peter',
      ticketQueue: [{ id: '1053' }],
      activeWork: {
        ticket: { id: '1052', tableRef: 'Table 4', items: [{ qty: 2, name: 'Espresso' }] },
        responsibleEmployee: { id: 'employee-peter', name: 'Peter' },
      },
      completedHistory: [
        {
          stationId: 'station-coffee', acceptedAt: '2026-08-16T15:00:00Z', finishedAt: '2026-08-16T15:04:00Z',
          responsibleEmployee: { id: 'employee-peter', name: 'Peter' },
          ticket: { id: '1051', tableRef: 'Table 7', stationAvailableAt: '2026-08-16T14:58:00Z', items: [{ qty: 2, name: 'Cappuccino' }] },
        },
      ],
    },
    'station-cocktails': {
      defaultWorkerId: null, ticketQueue: [], activeWork: null, completedHistory: [],
    },
  },
};

export const mockManagementLiveViewResult = buildManagementLiveViewResponse(mockLiveSnapshot);
export const mockTicketHistoryOptionsResult = buildTicketHistoryFilterOptions(mockLiveSnapshot);
export const mockTicketHistoryResult = buildCompletedTicketHistoryResponse(
  mockLiveSnapshot,
  { datePreset: 'current-business-day' },
  { now: new Date('2026-08-16T23:00:00Z').getTime() },
);
