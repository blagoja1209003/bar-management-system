import {
  createContext,
  useContext,
} from 'react';

export const ServerHealthContext =
  createContext('checking');

export function useServerHealthState() {
  return useContext(ServerHealthContext);
}
