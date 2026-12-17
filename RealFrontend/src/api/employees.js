import { apiRequest } from './http';

export async function createEmployee({
  employeeNumber,
  username,
  firstName,
  lastName,
  email,
  pin,
}) {
  const normalizedEmail = email.trim();

  const response = await apiRequest('/api/employees', {
    method: 'POST',
    body: {
      employeeNumber: employeeNumber.trim(),
      username: username.trim(),
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      ...(normalizedEmail
        ? { email: normalizedEmail }
        : {}),
      workerCredentialType: 'PIN',
      workerCredential: pin,
    },
  });

  return adaptEmployee(response);
}

export async function assignEmployeeRole({
  employeeId,
  roleCode,
  reason,
}) {
  return apiRequest(
    `/api/employees/${encodeURIComponent(employeeId)}/roles`,
    {
      method: 'POST',
      body: {
        roleCode,
        reason,
      },
    },
  );
}

export async function assignWorkerRole(employeeId) {
  try {
    await assignEmployeeRole({
      employeeId,
      roleCode: 'WORKER',
      reason: 'New employee created from management',
    });
  } catch (error) {
    if (error.code === 'ROLE_ALREADY_ASSIGNED') {
      return;
    }

    throw error;
  }
}

export async function createWorkerEmployee(input) {
  const employee = await createEmployee(input);

  try {
    await assignWorkerRole(employee.id);
  } catch (error) {
    const setupError = new Error(
      `${employee.name} was created, but worker access could not be assigned. ${error.message}`,
    );

    setupError.cause = error;
    setupError.employee = employee;
    throw setupError;
  }

  return employee;
}
function adaptEmployee(response) {
  return {
    id: response.id,
    employeeNumber: response.employeeNumber,
    username: response.username,
    firstName: response.firstName,
    lastName: response.lastName,

    name:
      response.displayName ??
      `${response.firstName} ${response.lastName}`.trim(),

    email: response.email ?? null,
    status: response.status,
    roles: response.roles ?? [],
  };
}

export async function loadEmployees({
  skip = 0,
  take = 50,
} = {}) {
  const query = new URLSearchParams({
    skip: String(skip),
    take: String(take),
  });

  const response = await apiRequest(
    `/api/employees?${query.toString()}`,
  );

  return {
    employees: response.employees.map(adaptEmployee),
    total: response.total,
  };
}

export async function loadEmployee(employeeId) {
  const response = await apiRequest(
    `/api/employees/${encodeURIComponent(employeeId)}`,
  );

  return adaptEmployee(response);
}

export async function updateEmployee({
  employeeId,
  firstName,
  lastName,
  email,
}) {
  const normalizedEmail = email.trim();

  const response = await apiRequest(
    `/api/employees/${encodeURIComponent(employeeId)}`,
    {
      method: 'PATCH',

      body: {
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: normalizedEmail || null,
      },
    },
  );

  return adaptEmployee(response);
}

export async function deactivateEmployee({
  employeeId,
  reason,
}) {
  const response = await apiRequest(
    `/api/employees/${encodeURIComponent(employeeId)}/deactivate`,
    {
      method: 'PATCH',

      body: {
        reason: reason.trim(),
      },
    },
  );

  return adaptEmployee(response);
}

export async function resetEmployeePin({
  employeeId,
  newPin,
}) {
  await apiRequest(
    `/api/employees/${encodeURIComponent(employeeId)}/reset-pin`,
    {
      method: 'PATCH',
      body: {
        pin: newPin,
      },
    },
  );
}

export async function forceSignOutEmployee({
  employeeId,
  reason = 'Session ended from management overview',
}) {
  return apiRequest(
    `/api/employees/${encodeURIComponent(employeeId)}/force-sign-out`,
    {
      method: 'PATCH',
      body: { reason },
    },
  );
}
