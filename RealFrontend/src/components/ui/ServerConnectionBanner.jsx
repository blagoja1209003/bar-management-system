import { useServerHealthState } from '../../context/ServerHealthContext';
import { DismissibleNotice } from './DismissibleNotice';
export function ServerConnectionBanner() {
  const connectionState = useServerHealthState();
  if (connectionState !== 'disconnected') {
    return null;
  }
  return (
    <DismissibleNotice
      className="fixed inset-x-0 top-0 z-[120] border-x-0 border-t-0 shadow-md"
      icon={<WifiOffIcon />}
      dismissLabel="Dismiss connection warning"
    >
      <strong>Connection lost.</strong>{' '}Trying to reconnect…
    </DismissibleNotice>
  );
}

function WifiOffIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M2 8.8a15 15 0 0 1 3.2-2" />
      <path d="M9.5 4.3A15.8 15.8 0 0 1 22 8.8" />
      <path d="M5 12.5a10.5 10.5 0 0 1 3.4-2" />
      <path d="M12.7 9.6a10.4 10.4 0 0 1 6.3 2.9" />
      <path d="M8.5 16.2a5.5 5.5 0 0 1 7 0" />
      <path d="M12 20h.01" />
      <path d="m3 3 18 18" />
    </svg>
  );
}
