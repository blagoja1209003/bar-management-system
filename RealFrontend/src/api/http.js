const configuredApiBaseUrl =
  import.meta.env.VITE_API_BASE_URL?.trim();

export const API_BASE_URL = (
  configuredApiBaseUrl || 'http://localhost:3000'
).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, options = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
    this.cause = options.cause;
  }
}

export function buildApiUrl(path) {
  const normalizedPath = path.startsWith('/')
    ? path
    : `/${path}`;

  return `${API_BASE_URL}${normalizedPath}`;
}

let refreshPromise = null;

async function sendRequest(path, options = {}) {
  const {
    body,
    headers = {},
    ...fetchOptions
  } = options;

  delete fetchOptions.skipRefresh;

  const response = await fetch(
    `${API_BASE_URL}${path}`,
    {
      ...fetchOptions,

      credentials: 'include',

      headers: {
        ...(body
          ? { 'Content-Type': 'application/json' }
          : {}),

        ...headers,
      },

      body: body
        ? JSON.stringify(body)
        : undefined,
    },
  );

  const responseBody =
    response.status === 204
      ? null
      : await response
          .json()
          .catch(() => null);

  if (!response.ok) {
    const error = new Error(
      responseBody?.error?.message ??
        'Request failed.',
    );

    error.status = response.status;
    error.code =
      responseBody?.error?.code;

    throw error;
  }

  return responseBody;
}

async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = sendRequest(
      '/api/auth/refresh',
      {
        method: 'POST',
        skipRefresh: true,
      },
    ).finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

export async function apiRequest(
  path,
  options = {},
) {
  try {
    return await sendRequest(
      path,
      options,
    );
  } catch (error) {
    const shouldRefresh =
      !options.skipRefresh &&
      path !== '/api/auth/refresh' &&
      path !== '/api/auth/login' &&
      error.status === 401 &&
      error.code === 'UNAUTHORIZED';

    if (!shouldRefresh) {
      throw error;
    }

      try {
  await refreshAccessToken();
} catch (refreshError) {
  const sessionHasEnded =
    refreshError.status === 401 ||
    refreshError.code === 'REFRESH_REQUIRED' ||
    refreshError.code === 'SESSION_ENDED';

  if (
    sessionHasEnded &&
    window.location.pathname !== '/sign-in'
  ) {
    window.location.replace('/sign-in');
  }

  throw refreshError;
  }

    return sendRequest(path, {
      ...options,
      skipRefresh: true,
    });
  }
}
