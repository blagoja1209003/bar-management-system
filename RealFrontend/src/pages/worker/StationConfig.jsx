import {
  useEffect,
  useState,
} from 'react';
import { useNavigate } from 'react-router-dom';
import { DismissibleNotice } from '../../components/ui/DismissibleNotice';

import { signOut } from '../../api/auth.js';
import {
  loadStationSetup,
  assignTabletStation
} from '../../api/stations.js';

import {
  isTabletNotVerifiedError,
} from '../../api/tablets.js';

import { unlockTicketBeeper } from '../../utils/ticketBeeper';

const stationIcons = {
  COFFEE: CoffeeIcon,
  DRINKS: DrinksIcon,
  COCKTAILS: DrinksIcon,
};

export function StationConfig() {
  const navigate = useNavigate();
  const [stationSetup, setStationSetup]=useState(null);
  const [
    selectedStationId,
    setSelectedStationId,
  ] = useState(null);

  const [
    isLoadingSetup,
    setIsLoadingSetup,
  ] = useState(true);

  const [setupError, setSetupError] =
    useState('');

  const [isSubmitting, setIsSubmitting] =
    useState(false);

  const [saveError, setSaveError] =
    useState('');

  const [isSigningOut, setIsSigningOut] =
    useState(false);

  const [signOutError, setSignOutError] =
    useState('');

  useEffect(() => {
    let isCancelled = false;

    async function loadSetup() {
      setIsLoadingSetup(true);
      setSetupError('');

      try {
        const setup = await loadStationSetup();

            if (isCancelled) {
              return;
            }

            setStationSetup(setup);

            const savedStationExists =
              setup.availableStations.some(
                (station) =>
                  station.id === setup.selectedStationId,
              );

            const firstStationId =
              setup.availableStations[0]?.id ?? null;

            setSelectedStationId(
              savedStationExists
                ? setup.selectedStationId
                : firstStationId,
            );

      } catch (error) {
        if (isCancelled) return;
        if(isTabletNotVerifiedError(error)){
            navigate('/tablet-not-registered',
              {
                replace: true,
              },
            );
            return;
          }
          setSetupError(error.message);
      } finally {
        if (!isCancelled) {
          setIsLoadingSetup(false);
        }
      }
    }

    loadSetup();

    return () => {
      isCancelled = true;
    };
  }, [navigate]);

  async function handleSignOut() {
    if (isSigningOut || isSubmitting) {
      return;
    }

    setSignOutError('');
    setSaveError('');
    setIsSigningOut(true);

    try {
      await signOut();

      navigate('/sign-in', {
        replace: true,
      });
    } catch (error) {
      setSignOutError(error.message);
    } finally {
      setIsSigningOut(false);
    }
  }

  async function handleContinue() {
    if (isSubmitting || isSigningOut) {
      return;
    }

    if (!selectedStationId) {
      setSaveError(
        'Please choose a station type.',
      );
      return;
    }

    void unlockTicketBeeper();

    setSaveError('');
    setSignOutError('');
    setIsSubmitting(true);

    try {
      await assignTabletStation({
        stationId: selectedStationId,
      });

      navigate('/work');
    } catch (error) {
      if(isTabletNotVerifiedError(error)){
        navigate('/tablet-not-registered',{
          replace: true,
        },);
        return;
      }
      setSaveError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  if (isLoadingSetup) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#f7f6f2] p-6">
        <div
          className="w-full max-w-md rounded-2xl border border-[#d9dfdb] bg-white p-8 text-center shadow-lg"
          role="status"
        >
          <p className="text-lg font-semibold text-[#65716b]">
            Loading tablet setup...
          </p>
        </div>
      </main>
    );
  }

  if (setupError) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-[#f7f6f2] p-6">
        <div className="w-full max-w-md rounded-2xl border border-red-200 bg-white p-8 text-center shadow-lg">
          <p className="mb-3 font-semibold">Station setup is unavailable.</p>
          <DismissibleNotice>
            {setupError}
          </DismissibleNotice>

          <button
            type="button"
            className="mt-6 min-h-12 rounded-xl bg-[#064e3b] px-6 font-bold text-white transition-colors hover:bg-[#043d2e] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#087a4b]/25"
            onClick={() =>
              window.location.reload()
            }
          >
            Retry
          </button>
        </div>
      </main>
    );
  }
//destrukcija na objektot samo otkako ke se popolni so info setup odnosno otkako ke prekine load za da ne se assigne na null
  if (!stationSetup) {
  return null;
    }

const {
  employee: defaultWorker,
  tablet,
  availableStations,
    } = stationSetup;

  return (
    <main className="min-h-dvh bg-[#f7f6f2] text-[#17201c]">
      <div className="mx-auto flex min-h-dvh w-full max-w-3xl flex-col px-6 py-8 sm:px-8">
        <header className="flex w-full items-center justify-between gap-6">
          <div className="min-w-0 text-left">
            <p className="text-sm font-extrabold tracking-[0.16em] text-[#086c42]">
              TABLET SETUP
            </p>

            <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#101914] sm:text-4xl">
              Welcome back, {defaultWorker.name}
            </h1>
          </div>

          <button
            type="button"
            className="flex min-h-14 shrink-0 items-center gap-3 whitespace-nowrap rounded-xl border-2 border-[#d98b86] bg-[#fffafa] px-5 text-lg font-bold text-[#a33a32] transition-colors hover:border-[#c96b63] hover:bg-[#fbe9e7] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#d98b86]/20 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={handleSignOut}
            disabled={
              isSigningOut || isSubmitting
            }
          >
            <SignOutIcon />

            {isSigningOut
              ? 'Signing out...'
              : 'Sign out'}
          </button>
        </header>

        <section className="mt-8 w-full flex-1 rounded-3xl border border-[#d9dfdb] bg-white p-7 shadow-[0_1.25rem_3rem_rgba(23,32,28,0.08)] sm:p-10">
          <div>
            <h2 className="m-0 text-4xl font-extrabold tracking-tight text-[#101914]">
              Choose station type
            </h2>

            <p className="mt-3 text-lg text-[#65716b]">
              Select which orders should appear
              on this tablet.
            </p>
          </div>

          <div className="mt-8 grid gap-3">
            <SetupFact
              icon={<WorkerIcon />}
              primary={defaultWorker.name}
              secondary="Default worker"
            />

            <SetupFact
              icon={<TabletIcon />}
              primary={tablet.name}
              secondary="This tablet"
            />
          </div>

          <section
            className="mt-9"
            aria-labelledby="station-type-title"
          >
            <h3
              id="station-type-title"
              className="sr-only"
            >
              Station type
            </h3>

            <div className="grid gap-5">
              {availableStations.map(
                (station) => {
                  const StationIcon =
                    stationIcons[station.type] ??
                    GenericStationIcon;

                  const isSelected =
                    selectedStationId ===
                    station.id;

                  return (
                    <button
                      key={station.id}
                      type="button"
                      aria-pressed={isSelected}
                      disabled={
                        isSubmitting ||
                        isSigningOut
                      }
                      onClick={() =>
                        setSelectedStationId(
                          station.id,
                        )
                      }
                      className={`relative flex min-h-60 w-full flex-col items-center justify-center gap-5 rounded-2xl border-2 px-8 py-8 text-center transition-all sm:min-h-64 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#087a4b]/20 disabled:cursor-not-allowed disabled:opacity-50 ${
                        isSelected
                          ? 'border-[#086c42] bg-[#edf6f1] text-[#064e3b] shadow-[0_0.75rem_2rem_rgba(8,108,66,0.10)]'
                          : 'border-[#d7deda] bg-white text-[#17201c] hover:border-[#8cab9a] hover:bg-[#fafcfb]'
                      }`}
                    >
                      {isSelected && (
                        <span className="absolute top-5 right-5 flex h-12 w-12 items-center justify-center rounded-full bg-[#086c42] text-white shadow-sm">
                          <CheckIcon />
                        </span>
                      )}

                      <span
                        className={`flex h-24 w-24 items-center justify-center ${
                          isSelected
                            ? 'text-[#086c42]'
                            : 'text-[#26332c]'
                        }`}
                      >
                        <StationIcon />
                      </span>

                      <span className="text-4xl font-extrabold">
                        {station.name}
                      </span>
                    </button>
                  );
                },
              )}
            </div>
          </section>

          <button
            type="button"
            className="mt-7 flex min-h-16 w-full items-center justify-center gap-4 rounded-xl bg-[#064e3b] px-6 text-xl font-extrabold text-white shadow-md transition-colors hover:bg-[#043d2e] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-[#087a4b]/25 disabled:cursor-not-allowed disabled:opacity-50"
            onClick={handleContinue}
            disabled={
              isSubmitting || isSigningOut
            }
          >
            <ArrowRightIcon />

            {isSubmitting
              ? 'Saving configuration...'
              : 'Continue to Work Queue'}
          </button>

          {saveError && (
            <DismissibleNotice className="mt-4 rounded-xl">
              {saveError}
            </DismissibleNotice>
          )}

          {signOutError && (
            <DismissibleNotice className="mt-4 rounded-xl">
              {signOutError}
            </DismissibleNotice>
          )}
        </section>
      </div>
    </main>
  );
}

function SetupFact({
  icon,
  primary,
  secondary,
}) {
  return (
    <div className="flex min-h-16 items-center gap-4 rounded-xl border border-[#d9dfdb] bg-[#fbfcfb] px-5 py-3">
      <span className="flex h-10 w-10 shrink-0 items-center justify-center text-[#086c42]">
        {icon}
      </span>

      <p className="min-w-0 text-lg">
        <strong className="font-bold text-[#17201c]">
          {primary}
        </strong>

        <span className="mx-2 text-[#98a39d]">
          ·
        </span>

        <span className="text-[#65716b]">
          {secondary}
        </span>
      </p>
    </div>
  );
}

function WorkerIcon() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="h-full w-full"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      aria-hidden="true"
    >
      <circle cx="24" cy="14" r="8" />

      <path d="M8 42c1-11 7-16 16-16s15 5 16 16H8Z" />
    </svg>
  );
}

function TabletIcon() {
  return (
    <svg
      viewBox="0 0 48 48"
      className="h-full w-full"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      aria-hidden="true"
    >
      <rect
        x="10"
        y="3"
        width="28"
        height="42"
        rx="3"
      />

      <path d="M10 37h28" />

      <circle
        cx="24"
        cy="41"
        r="1"
        fill="currentColor"
      />
    </svg>
  );
}

function CoffeeIcon() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-full w-full"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M18 24h29v14a13 13 0 0 1-13 13h-3a13 13 0 0 1-13-13V24Z" />

      <path d="M47 29h4a7 7 0 0 1 0 14h-5" />

      <path d="M13 55h40" />

      <path d="M25 17c-4-4 4-6 0-11" />

      <path d="M36 17c-4-4 4-6 0-11" />
    </svg>
  );
}

function DrinksIcon() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-full w-full"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M13 13h38L32 35 13 13Z" />

      <path d="M32 35v18" />

      <path d="M23 55h18" />

      <path d="M43 14a7 7 0 1 1 7 7" />
    </svg>
  );
}

function GenericStationIcon() {
  return (
    <svg
      viewBox="0 0 64 64"
      className="h-full w-full"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect
        x="11"
        y="10"
        width="42"
        height="44"
        rx="7"
      />

      <path d="M20 23h24" />
      <path d="M20 33h24" />
      <path d="M20 43h16" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-7 w-7"
      fill="none"
      stroke="currentColor"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="m5 12 4 4L19 7" />
    </svg>
  );
}

function SignOutIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-7 w-7"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M10 5H5v14h5" />

      <path d="M13 8l4 4-4 4" />

      <path d="M17 12H9" />
    </svg>
  );
}

function ArrowRightIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-8 w-8"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M5 12h14" />

      <path d="m14 6 6 6-6 6" />
    </svg>
  );
}
