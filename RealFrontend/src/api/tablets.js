import { apiRequest } from './http';


const TABLET_TOKEN_KEY =
  'bar-system-tablet-token';

const REGISTERED_TABLET_KEY =
  'bar-system-simulated-registered-tablet';

function toTablet(tablet) {
  return {
    id: tablet.id,
    deviceCode: tablet.deviceCode,
    displayName: tablet.displayName,
    status: tablet.status,
    registeredAt: tablet.registeredAt ?? null,
    lastSeenAt: tablet.lastSeenAt ?? null,
    revokedAt: tablet.revokedAt ?? null,
  };
}


export function getStoredTabletToken() {
  return localStorage.getItem(TABLET_TOKEN_KEY);
}

// Samo kazuva deka ovoj tablet e tuka; backendot go pamti lastSeenAt.
export async function sendTabletHeartbeat({ signal } = {}) {
  await tabletApiRequest('/api/tablets/heartbeat', {
    method: 'POST',
    signal,
  });
}

export function getTabletRequestHeaders() {
  const tabletToken = getStoredTabletToken();

  return tabletToken
    ? { 'X-Tablet-Token': tabletToken }
    : {};
}

export function storeTabletToken(tabletToken) {
  if (
    typeof tabletToken !== 'string' ||
    !tabletToken.trim()
  ) {
    throw new Error(
      'Tablet token is not available.',
    );
  }

  localStorage.setItem(
    TABLET_TOKEN_KEY,
    tabletToken.trim(),
  );
}

export function removeStoredTabletToken() {
  localStorage.removeItem(TABLET_TOKEN_KEY);
  localStorage.removeItem(REGISTERED_TABLET_KEY);
}

export async function createTablet({
  deviceCode,
  displayName,
}) {
  const response = await apiRequest(
    '/api/tablets',
    {
      method: 'POST',

      body: {
        deviceCode: deviceCode.trim(),
        displayName: displayName.trim(),
      },
    },
  );

  return {
    tablet: toTablet(response.tablet),

    registrationKey:
      response.registrationKey,
  };
}

export async function loadTablets({
  skip = 0,
  take = 50,
} = {}) {
  const query = new URLSearchParams({
    skip: String(skip),
    take: String(take),
  });

  const response = await apiRequest(
    `/api/tablets?${query.toString()}`,
  );

  return {
    tablets: response.tablets.map(toTablet),
    total: response.total,
  };
}

export async function loadTablet(tabletId) {
  const response = await apiRequest(
    `/api/tablets/${encodeURIComponent(tabletId)}`,
  );

  return toTablet(response);
}

export async function updateTablet({
  tabletId,
  displayName,
}) {
  const response = await apiRequest(
    `/api/tablets/${encodeURIComponent(tabletId)}`,
    {
      method: 'PATCH',
      body: { displayName: displayName.trim() },
    },
  );

  return toTablet(response);
}

export async function revokeTablet({
  tabletId,
  reason,
}) {
  const response = await apiRequest(
    `/api/tablets/${encodeURIComponent(tabletId)}/revoke`,
    {
      method: 'PATCH',
      body: { reason: reason.trim() },
    },
  );

  return toTablet(response);
}

export async function activateTablet({
  deviceCode,
  registrationKey,
}) {
  const response = await apiRequest(
    '/api/tablets/activate',
    {
      method: 'POST',

      body: {
        deviceCode: deviceCode.trim(),

        registrationKey:
          registrationKey.trim(),
      },
    },
  );

  const tablet = toTablet(response.tablet);

  storeTabletToken(
    response.tabletToken,
  );

  /*
   * Privremeno e potrebno dodeka stations.js
   * i tickets.js se uste koristat kako simulacija.
   */
  localStorage.setItem(
    REGISTERED_TABLET_KEY,
    JSON.stringify(tablet),
  );

  return {
    tablet,
    tabletToken:
      response.tabletToken,
  };
}

export function getStoredTablet() {
  const storedTablet = localStorage.getItem(
    REGISTERED_TABLET_KEY,
  );

  if (!storedTablet) {
    return null;
  }

  try {
    return JSON.parse(storedTablet);
  } catch {
    localStorage.removeItem(
      REGISTERED_TABLET_KEY,
    );

    return null;
  }
}

export function isTabletNotVerifiedError(
  error,
) {
  return (
    error?.status === 403 &&
    error?.code === 'TABLET_NOT_VERIFIED'
  );
}

export async function tabletApiRequest(
  path,
  options = {},
) {
  const {
    headers = {},
    ...requestOptions
  } = options;

  try {
    return await apiRequest(path, {
      ...requestOptions,

      headers: {
        ...headers,
        ...getTabletRequestHeaders(),
      },
    });
  } catch (error) {
    if (
      isTabletNotVerifiedError(error)
    ) {
      removeStoredTabletToken();
    }

    throw error;
  }
}
