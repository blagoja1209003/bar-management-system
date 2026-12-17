import { buildApiUrl } from './http';

export async function checkServerHealth({ signal } = {}) {
  const response = await fetch(
    buildApiUrl('/health'),
    {
      method: 'GET',
      cache: 'no-store',
      signal,
    },
  );

  if (!response.ok) {
    return false;
  }

  const health = await response
    .json()
    .catch(() => null);

  return health?.status === 'ok';
}
