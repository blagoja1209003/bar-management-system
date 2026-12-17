import { DismissibleNotice } from '../components/ui/DismissibleNotice';
import {
  NavLink,
  Outlet,
  useLocation,
  useNavigate,
} from 'react-router-dom';
import { useEffect, useState } from 'react';

import {
  loadAuthSession,
  signOut,
} from '../api/auth';

const navigationItems = [
  {
    id: 'overview',
    label: 'Overview',
    to: '/management',
    end: true,
  },
  {
    id: 'products',
    label: 'Products',
    to: '/management/products',
  },
  {
    id: 'employees',
    label: 'Employees',
    to: '/management/employees',
  },
  {
    id: 'shifts-and-time',
    label: 'Shifts & Time',
    to: '/management/shifts-and-time',
  },]
 const manageNavigationItems = [
  {
    id: 'manage-employees',
    icon: 'employees',
    label: 'Employees',
    to: '/management/manage/employees',
  },
  {
    id: 'manage-stations',
    icon: 'stations',
    label: 'Stations',
    to: '/management/manage/stations',
  },
  {
    id: 'manage-menu',
    icon: 'menu',
    label: 'Menu',
    to: '/management/manage/menu',
  },
  {
    id: 'manage-tablets',
    icon: 'tablets',
    label: 'Tablets',
    to: '/management/manage/tablets',
  },
];

export function ManagementLayout() {
  const navigate = useNavigate();
  const location = useLocation();
  const [session, setSession] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadingError, setLoadingError] = useState('');
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState('');
  const [isManageMenuOpen, setIsManageMenuOpen]=useState(true);
  const isManageMenuExpanded =
    isManageMenuOpen ||
    location.pathname.startsWith('/management/manage');

  useEffect(() => {
    let isCancelled = false;

    
    async function loadSession() {
      try {
        const data = await loadAuthSession();

        if (!isCancelled) {
          setSession(data);
          setLoadingError('');
        }
      } catch (error) {
        if (!isCancelled) {
          setLoadingError(error.message);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    loadSession();

    return () => {
      isCancelled = true;
    };
  }, []);

  async function handleManagerSignOut() {
    if (isSigningOut) {
      return;
    }

    setSignOutError('');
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

  if (isLoading) {
    return (
      <ManagementStatusScreen
        title="Opening your analytics workspace"
        message="Checking your management session..."
        isLoading
      />
    );
  }

  if (loadingError || !session) {
    return (
      <ManagementStatusScreen
        title="We could not open the workspace"
        message={
          loadingError ||
          'Your management session is no longer available. Please sign in again.'
        }
        actionLabel="Return to sign in"
        onAction={() => navigate('/sign-in', { replace: true })}
      />
    );
  }

  const managerName = session.employee?.name ?? 'Manager';

  return (
    <div className="management-canvas fixed inset-0 overflow-hidden text-left text-[#f2f8f4]">
      <div className="pointer-events-none absolute left-[12%] top-[-15%] h-96 w-96 rounded-full bg-emerald-400/10 blur-3xl" />
      <div className="pointer-events-none absolute bottom-[-20%] right-[5%] h-[30rem] w-[30rem] rounded-full bg-teal-300/10 blur-3xl" />

      <div className="relative z-10 grid h-full grid-cols-[14rem_minmax(0,1fr)] gap-3 p-3">
        <aside className="liquid-glass relative z-10 flex min-h-0 flex-col rounded-[20px] p-3">
          <div className='min-h-0 flex-1 overflow-y-auto pb-3'>
          <nav
            className="flex flex-col gap-2"
            aria-label="Analytics sections"
          >
            {navigationItems.map((item) => (
              <NavLink
                key={item.id}
                to={item.to}
                end={item.end}
                onClick={() => setSignOutError('')}
                className={({ isActive }) =>
                  [
                    'flex min-h-14 w-full items-center gap-3 rounded-xl border px-4 text-left text-sm font-semibold transition',
                    isActive
                      ? 'border-emerald-200/45 bg-emerald-300/15 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14),0_10px_30px_rgba(16,185,129,0.10)]'
                      : 'border-white/5 bg-white/[0.025] text-[#c7d8d0] hover:border-emerald-200/20 hover:bg-emerald-200/[0.07] hover:text-white',
                  ].join(' ')
                }
              >
                <NavigationIcon type={item.id} />
                <span>{item.label}</span>
              </NavLink>
            ))}

           <div className="mt-2 border-t border-white/10 pt-3">
              <button
                type="button"
                aria-expanded={isManageMenuExpanded}
                aria-controls="manage-navigation"
                onClick={() => {
                  setIsManageMenuOpen(
                    (currentValue) => !currentValue,
                  );
                }}
                className="flex min-h-14 w-full items-center gap-3 rounded-xl border border-white/5 bg-white/[0.025] px-4 text-left text-sm font-semibold text-[#c7d8d0] transition hover:border-emerald-200/20 hover:bg-emerald-200/[0.07] hover:text-white"
              >
                <NavigationIcon type="manage" />

                <span className="flex-1">
                  Manage
                </span>

                <svg
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  className={[
                    'h-4 w-4 transition-transform duration-200',
                    isManageMenuExpanded ? 'rotate-180' : '',
                  ].join(' ')}
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </button>

              <div
                id="manage-navigation"
                className={[
                  'grid transition-all duration-300',
                  isManageMenuExpanded
                    ? 'grid-rows-[1fr] opacity-100'
                    : 'grid-rows-[0fr] opacity-0',
                ].join(' ')}
              >
                <div className="overflow-hidden">
                  <div className="ml-4 mt-2 flex flex-col gap-2 border-l border-white/10 pl-3">
                    {manageNavigationItems.map((item) => (
                      <NavLink
                        key={item.id}
                        to={item.to}
                        className={({ isActive }) =>
                          [
                            'flex min-h-11 items-center rounded-xl border px-4 text-sm font-semibold transition',
                            isActive
                              ? 'border-emerald-200/40 bg-emerald-300/15 text-white'
                              : 'border-transparent text-[#a9c0b5] hover:bg-white/[0.05] hover:text-white',
                          ].join(' ')
                        }
                      >
                        <NavigationIcon type={item.icon} />
                        <span className='ml-3'>{item.label}</span>
                      </NavLink>
                    ))}
                  </div>
                </div>
              </div>
            </div> 
          </nav>
          </div>

          <div className="shrink-0 border-t border-emerald-100/10 pt-4">
            {signOutError && (
              <DismissibleNotice appearance="dark" className="mb-3 rounded-xl">
                {signOutError}
              </DismissibleNotice>
            )}

            <section
              aria-label="Current management account"
              className="flex min-h-14 items-center gap-3 rounded-2xl border border-white/5 bg-white/[0.025] px-5"
            >
              <NavigationIcon type="manager" />

              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#8da99c]">
                  Signed in as
                </p>

                <p className="truncate font-semibold text-white">
                  {managerName}
                </p>
              </div>
            </section>

            <button
              type="button"
              onClick={handleManagerSignOut}
              disabled={isSigningOut}
              className="mt-3 flex min-h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-red-300/25 bg-red-400/10 px-4 text-sm font-semibold text-red-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.05)] transition hover:border-red-200/40 hover:bg-red-400/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-200/35 disabled:cursor-wait disabled:opacity-55"
            >
              {isSigningOut ? (
                <span
                  aria-hidden="true"
                  className="h-4 w-4 animate-spin rounded-full border-2 border-red-100/25 border-t-red-100"
                />
              ) : (
                <NavigationIcon type="sign-out" />
              )}

              <span>{isSigningOut ? 'Signing out...' : 'Sign out'}</span>
            </button>
          </div>
        </aside>

        <main className="relative z-20 min-h-0 min-w-0 overflow-visible">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
function ManagementStatusScreen({
  title,
  message,
  isLoading = false,
  actionLabel,
  onAction,
}) {
  return (
    <main className="management-canvas fixed inset-0 flex items-center justify-center p-6 text-[#f2f8f4]">
      <div className="pointer-events-none absolute h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />

      <section className="liquid-glass relative w-full max-w-md rounded-[24px] border border-emerald-100/10 p-8 text-center shadow-2xl">
        {isLoading ? (
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-2 border-emerald-100/20 border-t-emerald-300" />
        ) : (
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-red-200/20 bg-red-300/10 font-black text-red-100">
            !
          </div>
        )}

        <h1 className="mt-5 text-xl font-bold text-white">{title}</h1>
        <p
          className="mt-2 text-sm leading-6 text-[#a9c0b5]"
          role={isLoading ? 'status' : 'alert'}
        >
          {message}
        </p>

        {actionLabel && (
          <button
            type="button"
            onClick={onAction}
            className="mt-6 min-h-11 rounded-xl bg-emerald-300 px-5 text-sm font-bold text-[#052e25] transition hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/40"
          >
            {actionLabel}
          </button>
        )}
      </section>
    </main>
  );
}

function NavigationIcon({ type }) {
  const icons = {
    overview: (
      <>
        <rect x="3" y="3" width="7" height="7" rx="1" />
        <rect x="14" y="3" width="7" height="7" rx="1" />
        <rect x="3" y="14" width="7" height="7" rx="1" />
        <rect x="14" y="14" width="7" height="7" rx="1" />
      </>
    ),
    products: (
      <>
        <path d="M9 3h6" />
        <path d="M10 3v4l-4 6v7h12v-7l-4-6V3" />
        <path d="M7 14h10" />
      </>
    ),
    employees: (
      <>
        <circle cx="12" cy="7" r="4" />
        <path d="M4 21c0-4.5 3.2-7 8-7s8 2.5 8 7" />
      </>
    ),
    'shifts-and-time': (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v6l4 2" />
      </>
    ),
    'add': (
        <>
          <circle cx="12" cy="12" r="9" />
          <path d="M12 8v8" />
          <path d="M8 12h8" />
        </>
      ),
    'add-employee': (
      <>
        <circle cx="9" cy="8" r="3.5" />
        <path d="M3 20c0-4 2.4-6.5 6-6.5 1.4 0 2.6.4 3.6 1.1" />
        <path d="M18 11v8" />
        <path d="M14 15h8" />
      </>
    ),
    'add-menu-category': (
      <>
        <rect x="3" y="4" width="11" height="6" rx="1.5" />
        <rect x="3" y="14" width="8" height="6" rx="1.5" />
        <path d="M18 11v8" />
        <path d="M14 15h8" />
      </>
    ),
    'category-routing': (
      <>
        <circle cx="6" cy="7" r="2.5" />
        <circle cx="18" cy="17" r="2.5" />
        <path d="M8.5 7h4a3 3 0 0 1 3 3v1" />
        <path d="M12.5 14H9a3 3 0 0 1-3-3v-1" />
        <path d="M13 11l2.5 2.5L18 11" />
      </>
    ),
    'add-station': (
      <>
        <rect x="3" y="4" width="13" height="16" rx="2" />
        <path d="M7 8h5" />
        <path d="M7 12h5" />
        <path d="M19 11v8" />
        <path d="M15 15h8" />
      </>
    ),
    'add-menu-item': (
      <>
        <path d="M7 3h6" />
        <path d="M8 3v4l-4 6v7h10" />
        <path d="M12 3v4l2.5 3.8" />
        <path d="M3.5 14h10" />
        <path d="M19 11v8" />
        <path d="M15 15h8" />
      </>
    ),
    manager: (
      <>
        <rect x="3" y="7" width="18" height="13" rx="2" />
        <path d="M8 7V4h8v3" />
        <path d="M3 12h18" />
      </>
    ),
    'sign-out': (
      <>
        <path d="M10 5H5v14h5" />
        <path d="M13 8l4 4-4 4" />
        <path d="M9 12h8" />
      </>
    ),
    manage: (
      <>
        <path d="M4 7h16" />
        <path d="M4 12h16" />
        <path d="M4 17h16" />
        <circle cx="8" cy="7" r="1.5" />
        <circle cx="16" cy="12" r="1.5" />
        <circle cx="10" cy="17" r="1.5" />
      </>
    ),

    stations: (
      <>
        <rect x="4" y="3" width="16" height="18" rx="2" />
        <path d="M8 8h8" />
        <path d="M8 12h8" />
        <path d="M8 16h5" />
      </>
    ),

    menu: (
      <>
        <path d="M5 4h14" />
        <path d="M5 9h14" />
        <path d="M5 14h14" />
        <path d="M5 19h9" />
      </>
    ),

    tablets: (
      <>
        <rect x="5" y="2" width="14" height="20" rx="2" />
        <path d="M10 18h4" />
      </>
    ),
  };

  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {icons[type]}
    </svg>
  );
}
