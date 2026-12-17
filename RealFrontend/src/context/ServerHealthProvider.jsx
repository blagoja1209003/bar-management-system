import { ServerHealthContext } from './ServerHealthContext';
import { useServerHealth } from '../hooks/useServerHealth';

export function ServerHealthProvider({ children }) {
  const connectionState = useServerHealth();

  return (
    <ServerHealthContext.Provider value={connectionState}>
      {children}
    </ServerHealthContext.Provider>
  );
}
