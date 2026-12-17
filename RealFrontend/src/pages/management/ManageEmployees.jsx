import { DismissibleNotice } from '../../components/ui/DismissibleNotice';
import {
  useEffect,
  useState,
} from 'react';

import { useLocation, useNavigate } from 'react-router-dom';

import { loadEmployees } from '../../api/employees';
import { AnalyticsPageFrame } from './AnalyticsPageFrame';

import { EmployeeDetailsPanel } from './EmployeeDetailsPanel';
import { AddEmployee } from './AddEmployee';
import { ManagementCreateDrawer } from './ManagementResourceControls';

export function ManageEmployees() {
  const navigate = useNavigate();
  const location = useLocation();
  const isAddingEmployee = location.pathname.endsWith('/new');

  const [employees, setEmployees] = useState([]);
  const [total, setTotal] = useState(0);

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] =
    useState('');

  const [reloadKey, setReloadKey] =
    useState(0);

  const [selectedEmployeeId, setSelectedEmployeeId]=useState(null);
  const [successMessage, setSuccessMessage] = useState('');

  function openAddEmployee() {
    setSuccessMessage('');
    navigate('/management/manage/employees/new');
  }

  function closeAddEmployee() {
    navigate('/management/manage/employees');
  }

  function handleEmployeeCreated(employee) {
    setEmployees((currentEmployees) => [employee, ...currentEmployees]);
    setTotal((currentTotal) => currentTotal + 1);
    setSuccessMessage(`${employee.name} was added successfully.`);
    closeAddEmployee();
  }

  useEffect(() => {
    let isCancelled = false;

    async function load() {
      try {
        const result = await loadEmployees();

        if (!isCancelled) {
          setEmployees(result.employees);
          setTotal(result.total);
          setError('');
        }
      } catch (requestError) {
        if (!isCancelled) {
          setEmployees([]);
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
  }, [reloadKey]);

  function handleRetry() {
    setIsLoading(true);
    setError('');

    setReloadKey(
      (currentKey) => currentKey + 1,
    );
  }

  return (
    <AnalyticsPageFrame
      eyebrow="BUSINESS MANAGEMENT"
      title="Manage employees"
    >
      <section className="liquid-glass flex min-h-0 flex-1 flex-col overflow-hidden rounded-[20px] border border-white/[0.07]">
        <header className="flex items-center justify-between gap-4 border-b border-white/[0.07] px-6 py-5">
          <div>
            <h2 className="text-lg font-bold text-white">
              Employees
            </h2>

            <p className="mt-1 text-sm text-[#a9c0b5]">
              {total} employee
              {total === 1 ? '' : 's'} registered
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              openAddEmployee();
            }}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-emerald-300 px-5 text-sm font-black text-[#052e25] transition hover:bg-emerald-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-200/40"
          >
            <span
              aria-hidden="true"
              className="text-lg leading-none"
            >
              +
            </span>

            Add employee
          </button>
        </header>

        {isLoading && (
          <EmployeeStatus
            message="Loading employees..."
            isLoading
          />
        )}

        {!isLoading && error && (
          <EmployeeStatus
            message={error}
            actionLabel="Try again"
            onAction={handleRetry}
            isError
          />
        )}

        {!isLoading &&
          !error &&
          employees.length === 0 && (
            <EmployeeStatus
              message="No employees have been added yet."
              actionLabel="Add first employee"
              onAction={() => {
                openAddEmployee();
              }}
            />
          )}

        {!isLoading &&
          !error &&
          employees.length > 0 && (
            <div className="min-h-0 flex-1 overflow-y-auto">
              <table className="w-full border-collapse text-left">
                <thead className="sticky top-0 z-10 bg-[#10231d]">
                  <tr className="border-b border-white/[0.07] text-xs uppercase tracking-[0.1em] text-[#8da99c]">
                    <th className="px-6 py-4 font-bold">
                      Employee
                    </th>

                    <th className="px-4 py-4 font-bold">
                      Employee number
                    </th>

                    <th className="px-4 py-4 font-bold">
                      Username
                    </th>

                    <th className="px-4 py-4 font-bold">
                      Status
                    </th>

                    <th className="px-6 py-4 text-right font-bold">
                      Actions
                    </th>
                  </tr>
                </thead>

                <tbody>
                  {employees.map((employee) => (
                    <EmployeeRow
                      key={employee.id}
                      employee={employee}
                      onManage={()=>{setSelectedEmployeeId(employee.id)}}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )}
      </section>
      {successMessage && (
        <div role="status" className="fixed bottom-6 right-6 z-40 rounded-xl border border-emerald-200/25 bg-[#16382d] px-5 py-3 text-sm font-bold text-emerald-100 shadow-2xl">
          {successMessage}
        </div>
      )}

      {isAddingEmployee && (
        <ManagementCreateDrawer eyebrow="Manage employees" title="Add employee" onClose={closeAddEmployee}>
          <AddEmployee embedded onCreated={handleEmployeeCreated} />
        </ManagementCreateDrawer>
      )}
    {selectedEmployeeId && (
   <EmployeeDetailsPanel
  key={selectedEmployeeId}
  employeeId={selectedEmployeeId}
  onClose={() => {
    setSelectedEmployeeId(null);
  }}
  onEmployeeChanged={(updatedEmployee) => {
    setEmployees((currentEmployees) =>
      currentEmployees.map((employee) =>
        employee.id === updatedEmployee.id
          ? updatedEmployee
          : employee,
      ),
    );
  }}
/>
)} 
    </AnalyticsPageFrame>
  );
}

function EmployeeRow({ employee, onManage }) {
  const isActive =
    employee.status === 'ACTIVE';

  return (
    <tr className="border-b border-white/[0.06] transition last:border-b-0 hover:bg-white/[0.035]">
      <td className="px-6 py-4">
        <p className="font-bold text-white">
          {employee.name}
        </p>

        <p className="mt-1 text-xs text-[#8da99c]">
          {employee.email ?? 'No email'}
        </p>
      </td>

      <td className="px-4 py-4 text-sm font-semibold text-[#c7d8d0]">
        {employee.employeeNumber}
      </td>

      <td className="px-4 py-4 text-sm text-[#a9c0b5]">
        {employee.username}
      </td>

      <td className="px-4 py-4">
        <span
          className={[
            'inline-flex min-h-7 items-center rounded-full border px-3 text-xs font-bold',
            isActive
              ? 'border-emerald-200/20 bg-emerald-300/10 text-emerald-100'
              : 'border-white/10 bg-white/[0.04] text-[#8da99c]',
          ].join(' ')}
        >
          {isActive ? 'Active' : 'Inactive'}
        </span>
      </td>

      <td className="px-6 py-4 text-right">
        <button
          type="button"
          className="min-h-10 rounded-lg border border-white/10 bg-white/[0.035] px-4 text-sm font-bold text-[#c7d8d0] transition hover:border-emerald-200/25 hover:bg-emerald-300/10 hover:text-white"
          onClick={onManage}
        >
          Manage
        </button>
      </td>
    </tr>
  );
}

function EmployeeStatus({
  message,
  actionLabel,
  onAction,
  isLoading = false,
  isError = false,
}) {
  return (
    <div className="flex min-h-72 flex-1 flex-col items-center justify-center px-6 text-center">
      {isLoading && (
        <span
          aria-hidden="true"
          className="mb-4 h-8 w-8 animate-spin rounded-full border-2 border-emerald-100/20 border-t-emerald-300"
        />
      )}

      {isError ? (
        <>
          <p className="mb-3 text-sm text-[#a9c0b5]">Unable to load employees.</p>
          <DismissibleNotice appearance="dark">{message}</DismissibleNotice>
        </>
      ) : <p role="status" className="text-sm text-[#a9c0b5]">{message}</p>}

      {actionLabel && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 min-h-10 rounded-lg border border-white/10 bg-white/[0.04] px-4 text-sm font-bold text-white transition hover:bg-white/[0.08]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}
