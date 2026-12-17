import { DismissibleNotice } from '../../components/ui/DismissibleNotice';
import {
  useEffect,
  useState,
} from 'react';

import {
  deactivateEmployee,
  loadEmployee,
  updateEmployee,
  resetEmployeePin
} from '../../api/employees';

export function EmployeeDetailsPanel({
  employeeId,
  onClose,
  onEmployeeChanged,
}) {
  const [employee, setEmployee] =
    useState(null);

  const [form, setForm] = useState({
    firstName: '',
    lastName: '',
    email: '',
  });

  const [isLoading, setIsLoading] =
    useState(true);

  const [isEditing, setIsEditing] =
    useState(false);

  const [isSaving, setIsSaving] =
    useState(false);

  const [error, setError] =
    useState('');

  const [formError, setFormError] =
    useState('');
  const [
  isConfirmingDeactivation,
  setIsConfirmingDeactivation,
] = useState(false);

  const [deactivationReason, setDeactivationReason] =
    useState('');

  const [isDeactivating, setIsDeactivating] =
    useState(false);

  const [deactivationError, setDeactivationError] =
    useState('');

  const [isResetOpen, setIsResetOpen] =
  useState(false);

  const [pinForm, setPinForm] = useState({
    newPin: '',
    confirmPin: '',
  });

  const [pinError, setPinError] =
    useState('');
  const [pinRequestError, setPinRequestError] = useState('');

  const [isResettingPin, setIsResettingPin] =
  useState(false);

  useEffect(() => {
    let isCancelled = false;

    async function load() {
      try {
        const result =
          await loadEmployee(employeeId);

        if (!isCancelled) {
          setEmployee(result);

          setForm({
            firstName: result.firstName,
            lastName: result.lastName,
            email: result.email ?? '',
          });

          setError('');
        }
      } catch (requestError) {
        if (!isCancelled) {
          setError(requestError.message);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    }

    load();

    return () => {
      isCancelled = true;
    };
  }, [employeeId]);

  function handleChange(event) {
    const { name, value } = event.target;

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));

    setFormError('');
  }

  function handleCancelEditing() {
    setForm({
      firstName: employee.firstName,
      lastName: employee.lastName,
      email: employee.email ?? '',
    });

    setFormError('');
    setIsEditing(false);
  }

  async function handleSave(event) {
    event.preventDefault();

    if (isSaving) {
      return;
    }

    if (
      !form.firstName.trim() ||
      !form.lastName.trim()
    ) {
      setFormError(
        'First name and last name are required.',
      );
      return;
    }

    setIsSaving(true);
    setFormError('');

    try {
      const updatedEmployee =
        await updateEmployee({
          employeeId,
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
        });

      setEmployee(updatedEmployee);
      setIsEditing(false);

      onEmployeeChanged?.(
        updatedEmployee,
      );
    } catch (requestError) {
      setFormError(requestError.message);
    } finally {
      setIsSaving(false);
    }
  }
  async function handleDeactivate(event) {
  event.preventDefault();

  if (isDeactivating) {
    return;
  }

  if (!deactivationReason.trim()) {
    setDeactivationError(
      'Enter a reason for deactivating this employee.',
    );
    return;
  }

  setIsDeactivating(true);
  setDeactivationError('');

  try {
    const deactivatedEmployee =
      await deactivateEmployee({
        employeeId,
        reason: deactivationReason,
      });

    setEmployee(deactivatedEmployee);

    setIsConfirmingDeactivation(false);
    setDeactivationReason('');

    onEmployeeChanged?.(
      deactivatedEmployee,
    );
  } catch (requestError) {
    setDeactivationError(
      requestError.message,
    );
  } finally {
    setIsDeactivating(false);
  }
}

  function openPinReset() {
    setIsConfirmingDeactivation(false);
    setPinForm({
      newPin: '',
      confirmPin: '',
    });

    setPinError('');
    setPinRequestError('');
    setIsResetOpen(true);
  }

  function closePinReset() {
    setPinForm({
      newPin: '',
      confirmPin: '',
    });

    setPinError('');
    setPinRequestError('');
    setIsResetOpen(false);
  }
  function handlePinChange(event) {
  const { name, value } = event.target;

  const numericValue = value
    .replace(/\D/g, '')
    .slice(0, 4);

  setPinForm((currentForm) => ({
    ...currentForm,
    [name]: numericValue,
  }));

  setPinError('');
  setPinRequestError('');
  }
  async function handlePinReset(event) {
  event.preventDefault();
  setPinRequestError('');

  if (!/^\d{4}$/.test(pinForm.newPin)) {
    setPinError(
      'The new PIN must contain exactly four digits.',
    );
    return;
  }

  if (
    pinForm.newPin !==
    pinForm.confirmPin
  ) {
    setPinError('The PIN values do not match.');
    return;
  }
  setIsResettingPin(true);
  setPinError('');

  try {
    await resetEmployeePin({
      employeeId,
      newPin: pinForm.newPin,
    });

    closePinReset();
  } catch (error) {
    setPinRequestError(error.message);
  } finally {
    setIsResettingPin(false);
  }
}
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/55 backdrop-blur-sm"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="employee-panel-title"
        className="flex h-full w-full max-w-lg flex-col border-l border-white/10 bg-[#10231d] p-6 shadow-2xl"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        <header className="flex items-start justify-between gap-4 border-b border-white/10 pb-5">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-emerald-300">
              Employee details
            </p>

            <h2
              id="employee-panel-title"
              className="mt-1 text-xl font-bold text-white"
            >
              {employee?.name ??
                'Loading employee'}
            </h2>
          </div>

          <button
            type="button"
            aria-label="Close employee details"
            onClick={onClose}
            className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-xl text-[#c7d8d0] transition hover:bg-white/[0.08] hover:text-white"
          >
            ×
          </button>
        </header>

        {isLoading && (
          <div className="flex min-h-64 flex-1 items-center justify-center">
            <div
              aria-label="Loading employee"
              className="h-8 w-8 animate-spin rounded-full border-2 border-emerald-100/20 border-t-emerald-300"
            />
          </div>
        )}

        {!isLoading && error && (
          <div className="mt-6">
            <p className="mb-3 text-sm text-[#a9c0b5]">Employee details are unavailable. Close this panel and try opening it again.</p>
            <DismissibleNotice appearance="dark">{error}</DismissibleNotice>
          </div>
        )}

        {!isLoading &&
          !error &&
          employee &&
          !isEditing && (
            <>
              {!isResetOpen &&
              !isConfirmingDeactivation && (
                <div className="mt-6 min-h-0 flex-1 space-y-4 overflow-y-auto">
                  <EmployeeDetail
                    label="Employee number"
                    value={employee.employeeNumber}
                  />

                  <EmployeeDetail
                    label="Username"
                    value={employee.username}
                  />

                  <EmployeeDetail
                    label="Email"
                    value={employee.email ?? 'No email'}
                  />

                  <EmployeeDetail
                    label="Status"
                    value={
                      employee.status === 'ACTIVE'
                        ? 'Active'
                        : 'Inactive'
                    }
                  />

                  <EmployeeDetail
                    label="Roles"
                    value={
                      employee.roles.length > 0
                        ? employee.roles.join(', ')
                        : 'No roles assigned'
                    }
                  />
                </div>
              )}

              <footer className="mt-6 border-t border-white/10 pt-5">
          {!isConfirmingDeactivation &&
            !isResetOpen && (
              <div className="flex w-full flex-col gap-3">
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      setIsEditing(true);
                    }}
                    disabled={
                      employee.status !== 'ACTIVE'
                    }
                    className="min-h-12 rounded-xl bg-emerald-300 px-5 text-sm font-black text-[#052e25] transition hover:bg-emerald-200 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Edit employee
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setIsConfirmingDeactivation(true);
                      setDeactivationError('');
                    }}
                    disabled={
                      employee.status !== 'ACTIVE'
                    }
                    className="min-h-12 rounded-xl border border-red-300/30 bg-red-400/10 px-5 text-sm font-bold text-red-100 transition hover:border-red-200/45 hover:bg-red-400/20 disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    Deactivate
                  </button>
                </div>

                <button
                  type="button"
                  onClick={openPinReset}
                  disabled={
                    employee.status !== 'ACTIVE'
                  }
                  className="min-h-12 w-full rounded-xl border border-amber-200/25 bg-amber-300/[0.08] px-5 text-sm font-bold text-amber-100 transition hover:border-amber-200/40 hover:bg-amber-300/[0.14] disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Reset PIN
                </button>
              </div>
            )}

          {isResetOpen && (
            <form
              onSubmit={handlePinReset}
              className="rounded-xl border border-amber-200/25 bg-amber-300/[0.06] p-4"
              noValidate
            >
              <h3 className="font-bold text-amber-100">
                Reset PIN for {employee.name}
              </h3>

              <p className="mt-1 text-sm leading-6 text-amber-100/70">
                Enter and confirm the employee&apos;s new
                four-digit PIN.
              </p>

              <label
                htmlFor="employee-new-pin"
                className="mb-2 mt-4 block text-sm font-bold text-[#dce7e1]"
              >
                New PIN
              </label>

              <input
                id="employee-new-pin"
                name="newPin"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={4}
                value={pinForm.newPin}
                onChange={handlePinChange}
                aria-invalid={Boolean(pinError)}
                className="min-h-12 w-full rounded-xl border border-white/10 bg-black/15 px-4 text-white outline-none transition focus:border-amber-200/45 focus:ring-4 focus:ring-amber-300/10"
              />

              <label
                htmlFor="employee-confirm-pin"
                className="mb-2 mt-4 block text-sm font-bold text-[#dce7e1]"
              >
                Confirm new PIN
              </label>

              <input
                id="employee-confirm-pin"
                name="confirmPin"
                type="password"
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={4}
                value={pinForm.confirmPin}
                onChange={handlePinChange}
                aria-invalid={Boolean(pinError)}
                className="min-h-12 w-full rounded-xl border border-white/10 bg-black/15 px-4 text-white outline-none transition focus:border-amber-200/45 focus:ring-4 focus:ring-amber-300/10"
              />

              {pinError && (
                <p
                  role="alert"
                  className="mt-3 text-sm font-semibold text-red-200"
                >
                  {pinError}
                </p>
              )}

              {pinRequestError && (
                <DismissibleNotice appearance="dark" className="mt-3 rounded-xl">
                  {pinRequestError}
                </DismissibleNotice>
              )}

              <div className="mt-5 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={closePinReset}
                  disabled={isResettingPin}
                  className="min-h-11 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm font-bold text-white transition hover:bg-white/[0.08]"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isResettingPin}
                  className="min-h-11 rounded-xl bg-amber-300 px-4 text-sm font-black text-[#302204] transition hover:bg-amber-200 disabled:cursor-wait disabled:opacity-50"
                >
                  {isResettingPin
                    ? 'Resetting...'
                    : 'Confirm reset'}
                </button>
              </div>
            </form>
          )}

          {isConfirmingDeactivation && (
            <form
              onSubmit={handleDeactivate}
              className="rounded-xl border border-red-300/25 bg-red-400/[0.08] p-4"
            >
              <h3 className="font-bold text-red-100">
                Deactivate {employee.name}?
              </h3>

              <p className="mt-1 text-sm leading-6 text-red-100/75">
                This employee will no longer be able to sign
                in. Their historical work data will remain
                available.
              </p>

              <label
                htmlFor="employee-deactivation-reason"
                className="mb-2 mt-4 block text-sm font-bold text-red-100"
              >
                Reason
              </label>

              <textarea
                id="employee-deactivation-reason"
                value={deactivationReason}
                onChange={(event) => {
                  setDeactivationReason(
                    event.target.value,
                  );

                  setDeactivationError('');
                }}
                rows={3}
                placeholder="For example: Employee left the company"
                className="w-full resize-none rounded-xl border border-red-200/20 bg-black/15 px-4 py-3 text-sm text-white outline-none placeholder:text-red-100/35 focus:border-red-200/45 focus:ring-4 focus:ring-red-300/10"
              />

              {deactivationError && (
                <DismissibleNotice appearance="dark" className="mt-2 rounded-xl">
                  {deactivationError}
                </DismissibleNotice>
              )}

              <div className="mt-4 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsConfirmingDeactivation(false);
                    setDeactivationReason('');
                    setDeactivationError('');
                  }}
                  disabled={isDeactivating}
                  className="min-h-11 rounded-xl border border-white/10 bg-white/[0.04] px-4 text-sm font-bold text-white transition hover:bg-white/[0.08] disabled:opacity-50"
                >
                  Keep employee
                </button>

                <button
                  type="submit"
                  disabled={isDeactivating}
                  className="min-h-11 rounded-xl bg-red-400/80 px-4 text-sm font-black text-white transition hover:bg-red-400 disabled:cursor-wait disabled:opacity-50"
                >
                  {isDeactivating
                    ? 'Deactivating...'
                    : 'Confirm deactivation'}
                </button>
              </div>
            </form>
          )}
        </footer>
            </>
          )}

        {!isLoading &&
          !error &&
          employee &&
          isEditing && (
            <form
              className="mt-6 flex flex-1 flex-col"
              onSubmit={handleSave}
              noValidate
            >
              <div className="space-y-5">
                <EmployeeEditField
                  label="First name"
                  name="firstName"
                  value={form.firstName}
                  onChange={handleChange}
                />

                <EmployeeEditField
                  label="Last name"
                  name="lastName"
                  value={form.lastName}
                  onChange={handleChange}
                />

                <EmployeeEditField
                  label="Email (optional)"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                />

                {formError && (
                  <DismissibleNotice appearance="dark">
                    {formError}
                  </DismissibleNotice>
                )}
              </div>

              <footer className="mt-auto flex gap-3 border-t border-white/10 pt-5">
                <button
                  type="button"
                  onClick={handleCancelEditing}
                  disabled={isSaving}
                  className="min-h-12 flex-1 rounded-xl border border-white/10 bg-white/[0.04] px-5 text-sm font-bold text-white transition hover:bg-white/[0.08] disabled:opacity-50"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="min-h-12 flex-1 rounded-xl bg-emerald-300 px-5 text-sm font-black text-[#052e25] transition hover:bg-emerald-200 disabled:cursor-wait disabled:opacity-50"
                >
                  {isSaving
                    ? 'Saving...'
                    : 'Save changes'}
                </button>
              </footer>
            </form>
          )}
      </aside>
    </div>
  );
}

function EmployeeDetail({
  label,
  value,
}) {
  return (
    <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-4 py-3">
      <p className="text-xs font-bold uppercase tracking-[0.1em] text-[#8da99c]">
        {label}
      </p>

      <p className="mt-1 font-semibold text-white">
        {value}
      </p>
    </div>
  );
}

function EmployeeEditField({
  label,
  name,
  ...inputProps
}) {
  const inputId = `edit-employee-${name}`;

  return (
    <div>
      <label
        htmlFor={inputId}
        className="mb-2 block text-sm font-bold text-[#dce7e1]"
      >
        {label}
      </label>

      <input
        id={inputId}
        name={name}
        className="min-h-12 w-full rounded-xl border border-white/10 bg-black/10 px-4 text-sm text-white outline-none transition focus:border-emerald-300/45 focus:bg-black/15 focus:ring-4 focus:ring-emerald-300/10"
        {...inputProps}
      />
    </div>
  );
}
