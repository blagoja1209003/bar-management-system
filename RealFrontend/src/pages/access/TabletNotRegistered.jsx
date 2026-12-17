import { useNavigate } from 'react-router-dom';

import { Button } from '../../components/ui/Button';

export function TabletNotRegistered() {
  const navigate = useNavigate();

  function handleReturnToSignIn() {
    navigate('/sign-in', {
      replace: true,
    });
  }

  return (
    <main className="flex min-h-screen w-full items-center justify-center bg-[#f7f8f6] p-6">
      <section className="w-full max-w-2xl overflow-hidden rounded-3xl border border-[#dce3df] bg-white shadow-xl">
        <div className="flex flex-col items-center px-8 py-12 text-center sm:px-14">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-[#eef5ef] text-[#086c42]">
            <TabletWarningIcon />
          </div>

          <p className="mt-7 text-sm font-extrabold tracking-[0.14em] text-[#086c42]">
            TABLET SETUP REQUIRED
          </p>

          <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-[#064e3b] sm:text-4xl">
            This tablet is not registered
          </h1>

          <p className="mt-4 max-w-lg text-lg leading-relaxed text-[#65716b]">
            A manager needs to register this tablet
            before you can start working.
          </p>

          <div className="mt-7 w-full max-w-md rounded-2xl border border-[#dce8e1] bg-[#f6faf7] px-5 py-4">
            <p className="text-sm font-semibold leading-relaxed text-[#52675b]">
              Please ask a manager to return to the
              sign-in page and complete the tablet
              registration.
            </p>
          </div>

          <Button
            variant="worker"
            className="mt-8 min-h-14 w-full max-w-md text-lg"
            onClick={handleReturnToSignIn}
          >
            Return to sign in
          </Button>
        </div>
      </section>
    </main>
  );
}

function TabletWarningIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-10 w-10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <rect
        x="5"
        y="2.5"
        width="14"
        height="19"
        rx="2.5"
      />

      <path d="M9.5 6.5h5" />
      <path d="M12 10v4" />
      <path d="M12 17.25h.01" />
    </svg>
  );
}