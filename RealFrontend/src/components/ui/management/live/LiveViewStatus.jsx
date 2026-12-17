import { DismissibleNotice } from '../../DismissibleNotice';
import { Link } from 'react-router-dom';

export function LiveViewStatus({ isLoading, error, onRetry, isAccessDenied = false }) {
  return (
    <div className="liquid-glass flex h-full min-h-72 items-center justify-center rounded-[20px] p-8 text-center">
      <div className="max-w-sm">
        {isLoading ? (
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-emerald-100/20 border-t-emerald-300" />
        ) : (
          <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl border border-red-200/20 bg-red-300/10 font-black text-red-100">
            !
          </div>
        )}

        <h2 className="mt-4 text-lg font-bold text-white">
          {isLoading ? 'Loading live operations' : isAccessDenied ? 'Management access required' : 'Live view unavailable'}
        </h2>
        {isLoading ? (
          <p className="mt-2 text-sm leading-6 text-[#a9c0b5]" role="status">
            Collecting the latest station and employee state.
          </p>
        ) : isAccessDenied ? (
          <p className="mt-2 text-sm leading-6 text-[#a9c0b5]" role="alert">
            The current account cannot view management data. Sign in with a manager account.
            Signing in as an employee in another tab of this browser also changes the account used here.
          </p>
        ) : (
          <DismissibleNotice appearance="dark" className="mt-2 rounded-xl">{error}</DismissibleNotice>
        )}

        {!isLoading && isAccessDenied ? (
          <Link
            to="/sign-in"
            className="mt-5 inline-flex min-h-11 items-center justify-center rounded-xl bg-emerald-300 px-5 text-sm font-bold text-[#052e25] transition hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-100"
          >
            Sign in as manager
          </Link>
        ) : !isLoading && onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="mt-5 min-h-10 rounded-xl bg-emerald-300 px-5 text-sm font-bold text-[#052e25] transition hover:bg-emerald-200"
          >
            Retry
          </button>
        ) : null}
      </div>
    </div>
  );
}
