import { useState } from 'react';

import { DismissibleNotice } from '../../components/ui/DismissibleNotice';
import {
  assignWorkerRole,
  createWorkerEmployee,
} from '../../api/employees';
import { ManagementFormFrame } from './ManagementResourceControls';

const emptyForm = {
  employeeNumber: '',
  firstName: '',
  lastName: '',
  username: '',
  email: '',
  pin: '',
  confirmPin: '',
};

export function AddEmployee({ embedded = false, onCreated }) {
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [requestError, setRequestError] = useState('');
  const [createdEmployee, setCreatedEmployee] = useState(null);
  const [pendingRoleEmployee, setPendingRoleEmployee] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRetryingRole, setIsRetryingRole] = useState(false);

  function handleChange(event) {
    const { name } = event.target;
    let { value } = event.target;

    if (name === 'pin' || name === 'confirmPin') {
      value = value.replace(/\D/g, '').slice(0, 4);
    }

    setForm((currentForm) => ({
      ...currentForm,
      [name]: value,
    }));

    setErrors((currentErrors) => ({
      ...currentErrors,
      [name]: '',
    }));
    setRequestError('');
    setCreatedEmployee(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (isSubmitting || pendingRoleEmployee) {
      return;
    }

    const validationErrors = validateEmployee(form);
    setErrors(validationErrors);

    if (Object.keys(validationErrors).length > 0) {
      return;
    }

    setRequestError('');
    setCreatedEmployee(null);
    setIsSubmitting(true);

    try {
      const employee = await createWorkerEmployee(form);

      setCreatedEmployee(employee);
      setPendingRoleEmployee(null);
      setForm(emptyForm);
      onCreated?.(employee);
    } catch (error) {
      if (error.employee) {
        setPendingRoleEmployee(error.employee);
        setForm(emptyForm);
      }

      setRequestError(error.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleRetryRole() {
    if (!pendingRoleEmployee || isRetryingRole) {
      return;
    }

    setIsRetryingRole(true);
    setRequestError('');

    try {
      await assignWorkerRole(pendingRoleEmployee.id);

      setCreatedEmployee(pendingRoleEmployee);
      setPendingRoleEmployee(null);
    } catch (error) {
      setRequestError(
        `Worker access still could not be assigned. ${error.message}`,
      );
    } finally {
      setIsRetryingRole(false);
    }
  }

  return (
    <ManagementFormFrame
      embedded={embedded}
      eyebrow="TEAM MANAGEMENT"
      title="Add employee"
      subtypes={[]}
    >
      <div className="h-full min-h-0 overflow-y-auto pr-1">
        <section className="liquid-glass min-h-full overflow-hidden rounded-[20px] border border-white/[0.07]">
          <form
            className="p-6"
            onSubmit={handleSubmit}
            noValidate
          >
            <div>
              <h2 className="text-xl font-bold text-white">
                New worker profile
              </h2>
              <p className="mt-1 max-w-xl text-sm leading-6 text-[#a9c0b5]">
                Add their basic details and choose the four-digit PIN they will use on registered tablets.
              </p>
            </div>

            {requestError && (
              <MessageBox tone="error" resetKey={requestError} actions={pendingRoleEmployee && (
                  <button
                    type="button"
                    onClick={handleRetryRole}
                    disabled={isRetryingRole}
                    className="mt-3 inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-red-100/25 bg-red-100/10 px-4 text-xs font-black text-red-50 transition hover:bg-red-100/20 disabled:cursor-wait disabled:opacity-55"
                  >
                    {isRetryingRole
                      ? 'Retrying...'
                      : 'Retry worker access'}
                  </button>
                )}>
                {requestError}
              </MessageBox>
            )}

            {createdEmployee && (
              <MessageBox tone="success">
                {createdEmployee.name} was added successfully and can now sign in with their PIN.
              </MessageBox>
            )}

            <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5">
              <EmployeeField
                label="Employee number"
                name="employeeNumber"
                value={form.employeeNumber}
                onChange={handleChange}
                error={errors.employeeNumber}
                placeholder="EMP-104"
                autoComplete="off"
              />

              <EmployeeField
                label="Username"
                name="username"
                value={form.username}
                onChange={handleChange}
                error={errors.username}
                placeholder="anna"
                autoComplete="off"
              />

              <EmployeeField
                label="First name"
                name="firstName"
                value={form.firstName}
                onChange={handleChange}
                error={errors.firstName}
                placeholder="Anna"
                autoComplete="given-name"
              />

              <EmployeeField
                label="Last name"
                name="lastName"
                value={form.lastName}
                onChange={handleChange}
                error={errors.lastName}
                placeholder="Petrova"
                autoComplete="family-name"
              />

              <div className="col-span-2">
                <EmployeeField
                  label="Email (optional)"
                  name="email"
                  type="email"
                  value={form.email}
                  onChange={handleChange}
                  error={errors.email}
                  placeholder="anna@example.com"
                  autoComplete="email"
                />
              </div>

              <EmployeeField
                label="Four-digit PIN"
                name="pin"
                type="password"
                value={form.pin}
                onChange={handleChange}
                error={errors.pin}
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={4}
                placeholder="••••"
              />

              <EmployeeField
                label="Confirm PIN"
                name="confirmPin"
                type="password"
                value={form.confirmPin}
                onChange={handleChange}
                error={errors.confirmPin}
                inputMode="numeric"
                autoComplete="new-password"
                maxLength={4}
                placeholder="••••"
              />
            </div>

            <div className="mt-7 flex items-center justify-end border-t border-white/[0.07] pt-5">
              <button
                type="submit"
                disabled={isSubmitting || Boolean(pendingRoleEmployee)}
                className="inline-flex min-h-12 min-w-40 items-center justify-center gap-2 rounded-xl bg-emerald-300 px-5 text-sm font-black text-[#052e25] shadow-[0_12px_35px_rgba(52,211,153,0.16)] transition hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/40 disabled:cursor-wait disabled:opacity-55"
              >
                {isSubmitting && (
                  <span
                    aria-hidden="true"
                    className="h-4 w-4 animate-spin rounded-full border-2 border-[#052e25]/25 border-t-[#052e25]"
                  />
                )}

                {isSubmitting ? 'Adding employee...' : 'Add employee'}
              </button>
            </div>
          </form>

        </section>
      </div>
    </ManagementFormFrame>
  );
}

function validateEmployee(form) {
  const errors = {};

  if (!form.employeeNumber.trim()) {
    errors.employeeNumber = 'Employee number is required.';
  }

  if (!form.firstName.trim()) {
    errors.firstName = 'First name is required.';
  }

  if (!form.lastName.trim()) {
    errors.lastName = 'Last name is required.';
  }

  if (form.username.trim().length < 3) {
    errors.username = 'Username must contain at least 3 characters.';
  }

  if (
    form.email.trim() &&
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())
  ) {
    errors.email = 'Enter a valid email address.';
  }

  if (!/^\d{4}$/.test(form.pin)) {
    errors.pin = 'PIN must contain exactly 4 digits.';
  }

  if (form.confirmPin !== form.pin) {
    errors.confirmPin = 'The PINs do not match.';
  }

  return errors;
}

function EmployeeField({
  label,
  name,
  error,
  ...inputProps
}) {
  const inputId = `employee-${name}`;
  const errorId = `${inputId}-error`;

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
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={`min-h-12 w-full rounded-xl border bg-black/10 px-4 text-sm text-white outline-none transition placeholder:text-[#647b70] focus:bg-black/15 focus:ring-4 focus:ring-emerald-300/10 ${
          error
            ? 'border-red-300/45 focus:border-red-300'
            : 'border-white/10 focus:border-emerald-300/45'
        }`}
        {...inputProps}
      />

      {error && (
        <p
          id={errorId}
          className="mt-1.5 text-xs font-semibold text-red-200"
        >
          {error}
        </p>
      )}
    </div>
  );
}

export function MessageBox({ tone, children, resetKey, actions }) {
  const isSuccess = tone === 'success';

  if (!isSuccess) {
    return (
      <DismissibleNotice appearance="dark" className="mt-5 rounded-xl" resetKey={resetKey} actions={actions}>
        {children}
      </DismissibleNotice>
    );
  }

  return (
    <div
      role={isSuccess ? 'status' : 'alert'}
      className={`mt-5 rounded-xl border px-4 py-3 text-sm font-semibold ${
        isSuccess
          ? 'border-emerald-200/25 bg-emerald-300/10 text-emerald-100'
          : 'border-red-200/25 bg-red-300/10 text-red-100'
      }`}
    >
      {children}
    </div>
  );
}
