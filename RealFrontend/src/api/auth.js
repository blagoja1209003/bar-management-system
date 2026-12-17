/*Testing ready */
import { apiRequest } from './http';

import {
  getTabletRequestHeaders
} from './tablets';

export async function loadAuthSession() {
  try {
    const response = await apiRequest(
      '/api/session',
    );

    return {
      accessMode: response.accessMode,

      employee: {
        id: response.employee.id,

        name:
          response.employee.name ??
          response.employee.displayName ??
          response.employee.firstName,
      },
    };
  } catch (error) {
    if (error.status === 401) {
      return null;
    }

    throw error;
  }
}


export async function signIn(credentials) {
  const isWorkerSignIn =
    credentials.username === null;

  const requestBody = isWorkerSignIn
    ? {
        pin: credentials.credential,
      }
    : {
        username: credentials.username,
        password: credentials.credential,
      };

  const response = await apiRequest(
    '/api/auth/login',
    {
      method: 'POST',

      headers: isWorkerSignIn
        ? getTabletRequestHeaders()
        : {},

      body: requestBody,
    },
  );

  return {
    accessMode: response.accessMode,

    employee: {
      id: response.employee.id,

      name:
        response.employee.firstName ??
        response.employee.displayName,
    },
  };
}
export async function signOut() {
  const response = await apiRequest(
    '/api/auth/logout',
    {
      method: 'POST',
    },
  );

  return {
    loggedOut: response.loggedOut,
  };
}
