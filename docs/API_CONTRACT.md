# API Overview

The Bar Management System API is organized into three categories of resources.

## Configuration Resources

These endpoints manage long-lived configuration data.
These resources support create, retrieve, update, and deactivate operations.

### Establishments
| Endpoint                                              | Method & Path                                           |
| ----------------------------------------------------- | ------------------------------------------------------- |
| **[Create Establishment](#create-establishment)**         | `POST /api/establishments`                              |
| **[Get Establishment](#get-establishment)**               | `GET /api/establishments/:establishmentId`              |
| **[Update Establishment](#update-establishment)**         | `PUT /api/establishments/:establishmentId`              |
| **[Deactivate Establishment](#deactivate-establishment)** | `PATCH /api/establishments/:establishmentId/deactivate` |

### Employees
| Endpoint                                    | Method & Path                                                                 |
| ------------------------------------------- | ----------------------------------------------------------------------------- |
| **[Create Employee](#create-employee)**         | `POST /api/establishments/:establishmentId/employees`                         |
| **[Get Employee](#get-employee)**               | `GET /api/establishments/:establishmentId/employees/:employeeId`              |
| **[Update Employee](#update-employee)**         | `PUT /api/establishments/:establishmentId/employees/:employeeId`              |
| **[Deactivate Employee](#deactivate-employee)** | `PATCH /api/establishments/:establishmentId/employees/:employeeId/deactivate` |

### Roles
| Endpoint                  | Method & Path            |
| ------------------------- | ------------------------ |
| **[List Roles](#list-roles)** | `GET /api/roles`         |
| **[Get Role](#get-role)**     | `GET /api/roles/:roleId` |

### Employee Roles
| Endpoint                                    | Method & Path                                                   |
| ------------------------------------------- | --------------------------------------------------------------- |
| **[Assign Role](#assign-role)**                 | `POST /api/employees/:employeeId/roles`                         |
| **[List Employee Roles](#list-employee-roles)** | `GET /api/employees/:employeeId/roles`                          |
| **[Revoke Role](#revoke-role)**                 | `PATCH /api/employees/:employeeId/roles/:employeeRoleId/revoke` |

### Tablets
| Endpoint                            | Method & Path                                                         |
| ----------------------------------- | --------------------------------------------------------------------- |
| **[Register Tablet](#register-tablet)** | `POST /api/establishments/:establishmentId/tablets`                   |
| **[Get Tablet](#get-tablet)**           | `GET /api/establishments/:establishmentId/tablets/:tabletId`          |
| **[Update Tablet](#update-tablet)**     | `PUT /api/establishments/:establishmentId/tablets/:tabletId`          |
| **[Revoke Tablet](#revoke-tablet)**     | `PATCH /api/establishments/:establishmentId/tablets/:tabletId/revoke` |

### Stations
| Endpoint                                  | Method & Path                                                               |
| ----------------------------------------- | --------------------------------------------------------------------------- |
| **[Create Station](#create-station)**         | `POST /api/establishments/:establishmentId/stations`                        |
| **[Get Station](#get-station)**               | `GET /api/establishments/:establishmentId/stations/:stationId`              |
| **[Update Station](#update-station)**         | `PUT /api/establishments/:establishmentId/stations/:stationId`              |
| **[Deactivate Station](#deactivate-station)** | `PATCH /api/establishments/:establishmentId/stations/:stationId/deactivate` |

### Bar Tables
| Endpoint                                      | Method & Path                                                               |
| --------------------------------------------- | --------------------------------------------------------------------------- |
| **[Create Bar Table](#create-bar-table)**         | `POST /api/establishments/:establishmentId/bar-tables`                      |
| **[Get Bar Table](#get-bar-table)**               | `GET /api/establishments/:establishmentId/bar-tables/:tableId`              |
| **[Update Bar Table](#update-bar-table)**         | `PUT /api/establishments/:establishmentId/bar-tables/:tableId`              |
| **[Deactivate Bar Table](#deactivate-bar-table)** | `PATCH /api/establishments/:establishmentId/bar-tables/:tableId/deactivate` |

### Menu Categories
| Endpoint                                              | Method & Path                                                                       |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------- |
| **[Create Menu Category](#create-menu-category)**         | `POST /api/establishments/:establishmentId/menu-categories`                         |
| **[Get Menu Category](#get-menu-category)**               | `GET /api/establishments/:establishmentId/menu-categories/:categoryId`              |
| **[Update Menu Category](#update-menu-category)**         | `PUT /api/establishments/:establishmentId/menu-categories/:categoryId`              |
| **[Deactivate Menu Category](#deactivate-menu-category)** | `PATCH /api/establishments/:establishmentId/menu-categories/:categoryId/deactivate` |

### Menu Items
| Endpoint                                      | Method & Path                                                                  |
| --------------------------------------------- | ------------------------------------------------------------------------------ |
| **[Create Menu Item](#create-menu-item)**         | `POST /api/establishments/:establishmentId/menu-items`                         |
| **[Get Menu Item](#get-menu-item)**               | `GET /api/establishments/:establishmentId/menu-items/:menuItemId`              |
| **[Update Menu Item](#update-menu-item)**         | `PUT /api/establishments/:establishmentId/menu-items/:menuItemId`              |
| **[Deactivate Menu Item](#deactivate-menu-item)** | `PATCH /api/establishments/:establishmentId/menu-items/:menuItemId/deactivate` |

### Routing Rules
| Endpoint                                            | Method & Path                                                                        |
| --------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **[Create Routing Rule](#create-routing-rule)**         | `POST /api/establishments/:establishmentId/routing-rules`                            |
| **[Get Routing Rule](#get-routing-rule)**               | `GET /api/establishments/:establishmentId/routing-rules/:routingRuleId`              |
| **[Update Routing Rule](#update-routing-rule)**         | `PUT /api/establishments/:establishmentId/routing-rules/:routingRuleId`              |
| **[Deactivate Routing Rule](#deactivate-routing-rule)** | `PATCH /api/establishments/:establishmentId/routing-rules/:routingRuleId/deactivate` |

## Operational Resources

These endpoints manage the current operational state of the system.
Most operational resources are updated through business actions (such as accepting or completing tickets) rather than generic CRUD operations.

### Work Sessions
| Endpoint                                  | Method & Path                                                                 |
| ----------------------------------------- | ----------------------------------------------------------------------------- |
| **[Start Work Session](#start-work-session)** | `POST /api/establishments/:establishmentId/work-sessions`                     |
| **[Get Work Session](#get-work-session)**     | `GET /api/establishments/:establishmentId/work-sessions/:workSessionId`       |
| **[End Work Session](#end-work-session)**     | `PATCH /api/establishments/:establishmentId/work-sessions/:workSessionId/end` |

### Tablet Station Assignments
| Endpoint                                                        | Method & Path                                                                             |
| --------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| **[Assign Tablet to Station](#assign-tablet-to-station)**           | `POST /api/establishments/:establishmentId/tablet-station-assignments`                    |
| **[Get Tablet Station Assignment](#get-tablet-station-assignment)** | `GET /api/establishments/:establishmentId/tablet-station-assignments/:assignmentId`       |
| **[End Tablet Station Assignment](#end-tablet-station-assignment)** | `PATCH /api/establishments/:establishmentId/tablet-station-assignments/:assignmentId/end` |

### Input Events
| Endpoint                                    | Method & Path                                                         |
| ------------------------------------------- | --------------------------------------------------------------------- |
| **[Receive Input Event](#receive-input-event)** | `POST /api/establishments/:establishmentId/input-events`              |
| **[List Input Events](#list-input-events)**     | `GET /api/establishments/:establishmentId/input-events`               |
| **[Get Input Event](#get-input-event)**         | `GET /api/establishments/:establishmentId/input-events/:inputEventId` |

### Orders
| Endpoint                      | Method & Path                                                       |
| ----------------------------- | ------------------------------------------------------------------- |
| **[List Orders](#list-orders)**   | `GET /api/establishments/:establishmentId/orders`                   |
| **[Get Order](#get-order)**       | `GET /api/establishments/:establishmentId/orders/:orderId`          |
| **[Cancel Order](#cancel-order)** | `PATCH /api/establishments/:establishmentId/orders/:orderId/cancel` |

### Order Lines
| Endpoint                              | Method & Path                                                            |
| ------------------------------------- | ------------------------------------------------------------------------ |
| **[List Order Lines](#list-order-lines)** | `GET /api/establishments/:establishmentId/orders/:orderId/lines`         |
| **[Get Order Line](#get-order-line)**     | `GET /api/establishments/:establishmentId/orders/:orderId/lines/:lineId` |

### Station Tickets
| Endpoint                                      | Method & Path                                                                       |
| --------------------------------------------- | ----------------------------------------------------------------------------------- |
| **[List Station Tickets](#list-station-tickets)** | `GET /api/establishments/:establishmentId/stations/:stationId/tickets`              |
| **[Get Station Ticket](#get-station-ticket)**     | `GET /api/establishments/:establishmentId/station-tickets/:ticketId`                |
| **[Accept Next Ticket](#accept-next-ticket)**     | `POST /api/establishments/:establishmentId/stations/:stationId/tickets/next/accept` |
| **[Accept Ticket](#accept-ticket)**               | `POST /api/establishments/:establishmentId/station-tickets/:ticketId/accept`        |
| **[Complete Ticket](#complete-ticket)**           | `PATCH /api/establishments/:establishmentId/station-tickets/:ticketId/complete`     |
| **[Reopen Ticket](#reopen-ticket)**               | `PATCH /api/establishments/:establishmentId/station-tickets/:ticketId/reopen`       |

## Event and History Resources

These endpoints expose immutable historical records.
These resources are append-only and are created automatically by the backend. The API provides read operations for monitoring, diagnostics, auditing, and reporting.

### Station Ticket Lines
| Endpoint                                                | Method & Path                                                                 |
| ------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **[List Station Ticket Lines](#list-station-ticket-lines)** | `GET /api/establishments/:establishmentId/station-tickets/:ticketId/lines`    |
| **[Get Station Ticket Line](#get-station-ticket-line)**     | `GET /api/establishments/:establishmentId/station-ticket-lines/:ticketLineId` |

### Ticket Responsibilities
| Endpoint                                                      | Method & Path                                                                         |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| **[List Ticket Responsibilities](#list-ticket-responsibilities)** | `GET /api/establishments/:establishmentId/station-tickets/:ticketId/responsibilities` |
| **[Get Ticket Responsibility](#get-ticket-responsibility)**       | `GET /api/establishments/:establishmentId/ticket-responsibilities/:responsibilityId`  |
| **[Reassign Ticket](#reassign-ticket)**                           | `PATCH /api/establishments/:establishmentId/station-tickets/:ticketId/reassign`       |

### Workflow Events
| Endpoint                                                          | Method & Path                                                                        |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| **[List Workflow Events](#list-workflow-events)**                     | `GET /api/establishments/:establishmentId/station-tickets/:ticketId/workflow-events` |
| **[Get Workflow Event](#get-workflow-event)**                         | `GET /api/establishments/:establishmentId/workflow-events/:workflowEventId`          |
| **[List Workflow Events by Tablet](#list-workflow-events-by-tablet)** | `GET /api/establishments/:establishmentId/tablets/:tabletId/workflow-events`         |

### Audit Events
| Endpoint                                | Method & Path                                                         |
| --------------------------------------- | --------------------------------------------------------------------- |
| **[List Audit Events](#list-audit-events)** | `GET /api/establishments/:establishmentId/audit-events`               |
| **[Get Audit Event](#get-audit-event)**     | `GET /api/establishments/:establishmentId/audit-events/:auditEventId` |

### Reviews
| Endpoint                            | Method & Path                                                           |
| ----------------------------------- | ----------------------------------------------------------------------- |
| **[Submit Review](#submit-review)**     | `POST /api/establishments/:establishmentId/reviews`                     |
| **[List Reviews](#list-reviews)**       | `GET /api/establishments/:establishmentId/reviews`                      |
| **[Get Review](#get-review)**           | `GET /api/establishments/:establishmentId/reviews/:reviewId`            |
| **[Moderate Review](#moderate-review)** | `PATCH /api/establishments/:establishmentId/reviews/:reviewId/moderate` |

# API Contract

## Create Establishment

### Purpose:
Create a new establishment (bar) and initialize its configuration.

### Method and path:
`POST /api/establishments`

### Authentication:
Required. Administrator privileges required.

### Request body:
| Field             | Type    | Required | Validation                                |
| ----------------- | ------- | -------- | ----------------------------------------- |
| code              | string  | Yes      | Unique, 1-50 characters                   |
| name              | string  | Yes      | 1-150 characters                          |
| ianaTimeZone      | string  | Yes      | Valid IANA time zone (e.g. Europe/Skopje) |
| businessDayCutoff | string  | Yes      | HH:MM:SS format                           |
| isActive          | boolean | No       | Defaults to true                          |

### Success:
- Status: `201 Created`
```json
{
  "data": {
    "id": "8b70c93f-7d43-4f6f-a08f-5210d9a8d95b",
    "code": "BAR001",
    "name": "Downtown Bar",
    "ianaTimeZone": "Europe/Skopje",
    "businessDayCutoff": "05:00:00",
    "isActive": true,
    "createdAt": "2026-08-02T14:25:31Z",
    "updatedAt": "2026-08-02T14:25:31Z"
  }
}
```

### Errors:
- 400 VALIDATION_ERROR 
    - Missing or invalid fields
    - Invalid Time Format
    - Invalid IANA time zone
- 401 UNAUTHORIZED
    - User not authenticated
- 403 FORBIDDEN
    - user lacks administrator permissions
- 409 CONFLICT
    - Establishment code already exists

### Notes:
- IDs are generated by the backend.
- isActive defaults to true.
- Timestamps are stored in UTC.

## Get Establishment

### Purpose:
Retrieve one establishment's configuration.

### Method and path:
`GET /api/establishments/:id`

### Authentication:
Required.

### Path parameters:
| Parameter | Type | Required |
| --------- | ---- | -------- |
| id        | UUID | Yes      |

### Success:
- Status: `200 Ok`
```json
{
  "data": {
    "id": "8b70c93f-7d43-4f6f-a08f-5210d9a8d95b",
    "code": "BAR001",
    "name": "Downtown Bar",
    "ianaTimeZone": "Europe/Skopje",
    "businessDayCutoff": "05:00:00",
    "isActive": true,
    "createdAt": "2026-08-02T14:25:31Z",
    "updatedAt": "2026-08-02T14:25:31Z"
  }
}
```
### Errors:
- 401 UNAUTHORIZED
- 404 ESTABLISHMENT_NOT_FOUND

## Update Establishment

### Purpose:
Update an establishment's configuration.

### Method and path:
`PUT /api/establishments/:id`

### Authentication:
Required. Administrator privileges required.

### Path parameters:
| Parameter | Type | Required |
| --------- | ---- | -------- |
| id        | UUID | Yes      |


### Request body:
| Field             | Type    | Validation           |
| ----------------- | ------- | -------------------- |
| name              | string  | 1-150 characters     |
| ianaTimeZone      | string  | Valid IANA time zone |
| businessDayCutoff | string  | HH:MM:SS             |
| isActive          | boolean | -                    |


### Success:
- Status: `200 Ok`
```json
{
  "data": {
    "id": "8b70c93f-7d43-4f6f-a08f-5210d9a8d95b",
    "code": "BAR001",
    "name": "Downtown Bar",
    "ianaTimeZone": "Europe/Skopje",
    "businessDayCutoff": "04:00:00",
    "isActive": true,
    "updatedAt": "2026-08-02T15:02:10Z"
  }
}
```

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND

### Notes:
- The establishment code cannot be changed.
- updatedAt is automatically updated by the backend.

## Deactivate Establishment

### Purpose:
Deactivate an establishment without deleting historical data.

### Method and path:
`PATCH /api/establishments/:id/deactivate`

### Authentication:
Required. Administrator privileges required.

### Path parameters:
| Parameter | Type | Required |
| --------- | ---- | -------- |
| id        | UUID | Yes      |

### Success:
- Status: `200 Ok`
```json
{
  "message": "Establishment deactivated successfully."
}
```

### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND

### Notes:
- Historical records remain unchanged.
- The establishment is marked as inactive by setting isActive to false.
- No records are physically deleted.

## Create Employee

### Purpose:
Create a new employee account for an establishment.

### Method and path:
`POST /api/establishments/:establishmentId/employees`

### Authentication:
Required. Administrator privileges required.

### Path parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |

### Request Body:
| Field                | Type   | Required | Validation                                                        |
| -------------------- | ------ | -------- | ----------------------------------------------------------------- |
| employeeNumber       | string | Yes      | 1-50 characters                                                   |
| username             | string | Yes      | Unique, 1-80 characters                                           |
| firstName            | string | Yes      | 1-100 characters                                                  |
| lastName             | string | Yes      | 1-100 characters                                                  |
| displayName          | string | Yes      | 1-150 characters                                                  |
| email                | string | No       | Valid email, unique if provided                                   |
| workerCredentialType | string | Yes      | `PIN` or `PASSWORD`                                               |
| workerSecret         | string | Yes      | Plain credential; hashed by backend                               |
| managementPassword   | string | No       | Plain password; hashed by backend if management access is enabled |
| status               | string | No       | Defaults to `ACTIVE`                                              |

### Success:
- Status: `201 Created`
```json
{
  "data": {
    "id": "4c15b0f4-2d45-43dc-9d95-8d2fdd8dbdd5",
    "establishmentId": "8b70c93f-7d43-4f6f-a08f-5210d9a8d95b",
    "employeeNumber": "EMP001",
    "username": "marc",
    "firstName": "Marc",
    "lastName": "Johnson",
    "displayName": "Marc",
    "email": "marc@example.com",
    "managementAccessStatus": "NONE",
    "status": "ACTIVE",
    "createdAt": "2026-08-02T15:20:10Z",
    "updatedAt": "2026-08-02T15:20:10Z"
  }
}
```

### Errors:
- 400 BAD_REQUEST
    - Missing or invalid fields
    - Invalid credential type
    - Invalid email format
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 409 CONFLICT
    - Username already exists
    - Employee number already exists
    - Email already exists

### Notes:
- Passwords and PINs are never stored in plain text.
- The backend hashes all credentials before saving.
- Failed login count begins at 0.
- Authentication version begins at 1.

## Get Employee

### Purpose:
Retrieve a specific employee belonging to an establishment.

### Method and path:
`GET /api/establishments/:establishmentId/employees/:employeeId`

### Authentication:
Required.

Path parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| employeeId      | UUID | Yes      |

### Success:
- Status: `200 Ok`
```json
{
  "data": {
    "id": "4c15b0f4-2d45-43dc-9d95-8d2fdd8dbdd5",
    "establishmentId": "8b70c93f-7d43-4f6f-a08f-5210d9a8d95b",
    "employeeNumber": "EMP001",
    "username": "marc",
    "firstName": "Marc",
    "lastName": "Johnson",
    "displayName": "Marc",
    "email": "marc@example.com",
    "managementAccessStatus": "ACTIVE",
    "status": "ACTIVE",
    "lastLoginAt": "2026-08-01T18:45:21Z",
    "createdAt": "2026-07-25T10:15:40Z",
    "updatedAt": "2026-08-01T18:45:21Z"
  }
}
```

### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 EMPLOYEE_NOT_FOUND

### Notes:
- The employee must belong to the specified establishment.
- Credential hashes, activation tokens, reset tokens, and other security-sensitive fields are never returned.

## Update Employee

### Purpose:
Update an existing employee's profile or account status.

### Method and path:
`PUT /api/establishments/:establishmentId/employees/:employeeId`

### Authentication:
Required. Administrator privileges required.

### Path parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| employeeId      | UUID | Yes      |

### Request Body:
| Field                  | Type   |
| ---------------------- | ------ |
| firstName              | string |
| lastName               | string |
| displayName            | string |
| email                  | string |
| status                 | string |
| managementAccessStatus | string |

### Success:
- Status: `200 Ok`
```json
{
  "data": {
    "id": "4c15b0f4-2d45-43dc-9d95-8d2fdd8dbdd5",
    "displayName": "Marc J.",
    "email": "marc@example.com",
    "status": "ACTIVE",
    "updatedAt": "2026-08-02T16:05:31Z"
  }
}
```

### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 EMPLOYEE_NOT_FOUND
- 409 CONFLICT
    - Username or email already exists

### Notes:
- The employee must belong to the specified establishment.
- Passwords, PINs, and authentication credentials cannot be changed through this endpoint.
- `updatedAt` is automatically updated by the backend.

## Deactivate Employee

### Purpose:
Deactivate an employee while preserving all historical records.

### Method and path:
`PATCH /api/establishments/:establishmentId/employees/:employeeId/deactivate`

### Authentication:
Required. Administrator privileges required.

### Success:
- Status: `200 Ok`
```json
{
  "message": "Employee deactivated successfully."
}
```

### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 EMPLOYEE_NOT_FOUND

### Notes:
- The employee must belong to the specified establishment.
- The employee record is never deleted.
- `status` is updated to `INACTIVE` (or your chosen inactive status), preventing future logins.
- Existing work sessions, workflow actions, orders, and audit history remain linked to the employee.

## Employee Login

### Purpose:
Authenticate an employee and issue a short-lived access token.

### Method and path:
`POST /api/auth/login`

### Authentication:
Not required.

### Request Body:
| Field      | Type   | Required |
| ---------- | ------ | -------- |
| username   | string | Yes      |
| credential | string | Yes      |


### Success:
- Status: `200 Ok`
```json
{
  "data": {
    "accessToken": "<JWT>",
    "expiresIn": 900,
    "employee": {
      "id": "4c15b0f4-2d45-43dc-9d95-8d2fdd8dbdd5",
      "displayName": "Marc",
      "managementAccessStatus": "ACTIVE"
    }
  }
}
```

### Errors:
- 400 BAD_REQUEST
- 401 INVALID_CREDENTIALS
- 423 ACCOUNT_LOCKED
- 403 ACCOUNT_DISABLED

### Notes:
- The backend validates the supplied PIN or password against the stored hash.
- Failed login attempts increment `failedLoginCount`.
- Successful login resets the failure count and updates `lastLoginAt`.
- The issued token is validated on every protected request using the employee's current `status`, `authVersion`, and assigned roles. No session records are stored in the database.

## Create Role
Created thorugh prisma / SQL.

## Get Role

### Purpose:
Retrieve a specific role.

### Method and path:
`GET /api/establishments/:establishmentId/roles/:roleId`

### Authentication:
Required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| roleId          | UUID | Yes      |

### Success:
- Status: `200 Ok`
```json
{
  "data": {
    "id": "3c98bc31-55f4-43a2-bb72-c5307e63b52f",
    "code": "SUPERVISOR",
    "name": "Supervisor",
    "description": "Manages daily operations.",
    "isActive": true,
    "createdAt": "2026-08-03T09:15:00Z"
  }
}
```

### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 ROLE_NOT_FOUND

### Notes:
- The role must belong to the specified establishment.

## Update Role
Updated through prisma / sql.

## Deactivate Role

### Purpose:
Deactivate a role while preserving existing employee assignments.

### Method and path:
`PATCH /api/establishments/:establishmentId/roles/:roleId/deactivate`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| roleId          | UUID | Yes      |

### Success:
- Status: `200 Ok`
```json
{
  "message": "Role deactivated successfully."
}
```

### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 ROLE_NOT_FOUND

### Notes:
- The role is marked inactive by setting `isActive` to `false`.
- Existing `EMPLOYEE_ROLE` assignments are preserved for historical accuracy.
- Inactive roles cannot be assigned to additional employees.

## Assign Role to Employee

### Purpose:
Assign a role to an employee.

### Method and path:
`POST /api/establishments/:establishmentId/employees/:employeeId/roles`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| employeeId      | UUID | Yes      |

### Request Body:
| Field  | Type   | Required | Validation                    |
| ------ | ------ | -------- | ----------------------------- |
| roleId | UUID   | Yes      | Must reference an active role |
| reason | string | No       | Optional explanation          |

### Success:
- Status: `201 Created`
```json
{
  "data": {
    "id": "91b1a2de-72d2-4f0f-bd0f-40d9dca1c3d6",
    "employeeId": "4c15b0f4-2d45-43dc-9d95-8d2fdd8dbdd5",
    "roleId": "8d2b3ef4-4dc7-4d4d-a5b2-cd7f25f0f7f1",
    "grantedByEmployeeId": "9c47b861-0aef-4bcb-bfd5-fb7cf0c45d17",
    "grantedAt": "2026-08-03T09:45:00Z",
    "revokedAt": null,
    "reason": "Promoted to supervisor."
  }
}
```

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 EMPLOYEE_NOT_FOUND
- 404 ROLE_NOT_FOUND
- 409 ROLE_ALREADY_ASSIGNED

### Notes:
- Only one active assignment for the same employee and role is allowed.
- `grantedByEmployeeId` is taken from the authenticated administrator.
- An `AUDIT_EVENT` is created automatically.

## Get Employee Roles

### Purpose:
Retrieve all role assignments for an employee.

### Method and path:
`GET /api/establishments/:establishmentId/employees/:employeeId/roles`

### Authentication:
Required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| employeeId      | UUID | Yes      |

### Success:
- Status: `200 Ok`
```json
{
  "data": [
    {
      "id": "91b1a2de-72d2-4f0f-bd0f-40d9dca1c3d6",
      "roleId": "8d2b3ef4-4dc7-4d4d-a5b2-cd7f25f0f7f1",
      "roleCode": "ADMINISTRATOR",
      "roleName": "Administrator",
      "grantedAt": "2026-08-03T09:45:00Z",
      "revokedAt": null
    }
  ]
}
```

### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 EMPLOYEE_NOT_FOUND

### Notes:
- By default, returns active role assignments.
- Historical assignments may be included using an optional query parameter (e.g., `?includeRevoked=true`).

## Revoke Employee Roles

### Purpose:
Revoke an employee's role while preserving assignment history.

### Method and path:
`PATCH /api/establishments/:establishmentId/employees/:employeeId/roles/:roleId/revoke`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| employeeId      | UUID | Yes      |
| roleId          | UUID | Yes      |

### Request Body
| Field  | Type   | Required |
| ------ | ------ | -------- |
| reason | string | No       |

### Success:
- Status: `200 Ok`
```json
{
  "message": "Role revoked successfully."
}
```

### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 EMPLOYEE_NOT_FOUND
- 404 ROLE_ASSIGNMENT_NOT_FOUND

### Notes:
- The assignment is not deleted.
- The backend sets `revokedAt` to the current UTC timestamp.
- An `AUDIT_EVENT` is created automatically.
- Once revoked, the role is no longer considered during authorization checks.

## Register Device

### Purpose:
Register a new tablet for an establishment.

### Method and path:
`POST /api/establishments/:establishmentId/tablets`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |

### Request Body
| Field           | Type   | Required | Validation                      |
| --------------- | ------ | -------- | ------------------------------- |
| deviceCode      | string | Yes      | Unique within the establishment |
| displayName     | string | Yes      | 1-100 characters                |
| registrationKey | string | Yes      | Plain registration key          |

### Success:
- Status: `201 Created`
```json
{
  "data": {
    "id": "e5e9e5c4-7b95-4ef7-96e7-2b531d2fd72e",
    "deviceCode": "TAB-001",
    "displayName": "Coffee Station Tablet",
    "status": "ACTIVE",
    "registeredAt": "2026-08-03T10:15:42Z",
    "createdAt": "2026-08-03T10:15:42Z"
  }
}
```

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 409 DEVICE_ALREADY_REGISTERED

### Notes:
- The registration key is hashed before storage.
- The raw registration key is never stored.

## Get Device

### Purpose:
Retrieve a registered tablet.

### Method and path:
`GET /api/establishments/:establishmentId/tablets/:tabletId`

### Authentication:
Required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| tabletId        | UUID | Yes      |

### Success:
- Status: `200 Ok`
```json
{
  "data": {
    "id": "e5e9e5c4-7b95-4ef7-96e7-2b531d2fd72e",
    "deviceCode": "TAB-001",
    "displayName": "Coffee Station Tablet",
    "status": "ACTIVE",
    "registeredAt": "2026-08-03T10:15:42Z",
    "lastSeenAt": "2026-08-03T14:30:11Z"
  }
}
```

### Errors:
- 401 UNAUTHORIZED
- 404 ESTABLISHMENT_NOT_FOUND
- 404 TABLET_NOT_FOUND

## Update Device

### Purpose:
Update a tablet's display information.

### Method and path:
`PUT /api/establishments/:establishmentId/tablets/:tabletId`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| tabletId        | UUID | Yes      |

### Request Body:
| Field       | Type   |
| ----------- | ------ |
| displayName | string |

### Success:
- Status: `200 Ok`
```json
{
  "data": {
    "id": "e5e9e5c4-7b95-4ef7-96e7-2b531d2fd72e",
    "displayName": "Main Coffee Tablet",
    "updatedAt": "2026-08-03T15:02:40Z"
  }
}
```

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 TABLET_NOT_FOUND

### Notes:
- `deviceCode` cannot be changed after registration.

## Revoke Device

### Purpose:
Revoke a tablet's registration and prevent future use.

### Method and path:
`PATCH /api/establishments/:establishmentId/tablets/:tabletId/revoke`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| tabletId        | UUID | Yes      |

### Request Body:
| Field  | Type   | Required |
| ------ | ------ | -------- |
| reason | string | No       |

### Success:
- Status: `200 Ok`
```json
{
  "message": "Tablet revoked successfully."
}
```

### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 TABLET_NOT_FOUND

### Notes:
- The backend sets status to `REVOKED`.
- `revokedAt` is set to the current UTC timestamp.
- `revocationReason` is stored if provided.
- Revoked tablets cannot authenticate, start work sessions, or perform workflow actions.
- Historical station assignments and workflow events remain linked to the tablet.

## Start Work Session

### Purpose:
Start a new work session for an employee.

### Method and path:
`POST /api/establishments/:establishmentId/work-sessions`

### Authentication:
Required. Employee authentication required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |

### Request Body:
| Field          | Type   | Required | Validation                            |
| -------------- | ------ | -------- | ------------------------------------- |
| employeeId     | UUID   | Yes      | Must belong to the establishment      |
| tabletId       | UUID   | No       | Must reference an active tablet       |
| identityMethod | string | Yes      | `USERNAME_PIN` or `USERNAME_PASSWORD` |

### Success:
- Status: `201 Created`
```json
{
  "data": {
    "id": "7f3f3eb0-2b7f-4db8-a0d3-0bdb0b8aeea5",
    "employeeId": "4c15b0f4-2d45-43dc-9d95-8d2fdd8dbdd5",
    "startedFromTabletId": "e5e9e5c4-7b95-4ef7-96e7-2b531d2fd72e",
    "startedAt": "2026-08-03T08:00:00Z",
    "endedAt": null,
    "correlationId": "cfaf934e-f652-43b6-b56d-3649e58e9a87"
  }
}
```

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 EMPLOYEE_NOT_FOUND
- 404 TABLET_NOT_FOUND
- 409 ACTIVE_WORK_SESSION_EXISTS

### Notes:
- Only one active work session is allowed per employee.
- A work session is required before performing protected worker actions.

## Get Work Session

### Purpose:
Retrieve a specific work session.

### Method and path:
`GET /api/establishments/:establishmentId/work-sessions/:workSessionId`

### Authentication:
Required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| workSessionId   | UUID | Yes      |

### Success:
- Status: `200 Ok`
Returns the work session details.

### Errors:
- 401 UNAUTHORIZED
- 404 ESTABLISHMENT_NOT_FOUND
- 404 WORK_SESSION_NOT_FOUND

## List Employee Work Sessions

### Purpose:
Retrieve the work session history for an employee.

### Method and path:
`GET /api/establishments/:establishmentId/employees/:employeeId/work-sessions`

### Authentication:
Required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| employeeId      | UUID | Yes      |

### Request Body:
| Field          | Type   | Required | Validation                            |
| -------------- | ------ | -------- | ------------------------------------- |
| employeeId     | UUID   | Yes      | Must belong to the establishment      |
| tabletId       | UUID   | No       | Must reference an active tablet       |
| identityMethod | string | Yes      | `USERNAME_PIN` or `USERNAME_PASSWORD` |

### Success:
- Status: `200 Ok`
Returns all work sessions for the employee.

### Errors:
- 401 UNAUTHORIZED
- 404 ESTABLISHMENT_NOT_FOUND
- 404 EMPLOYEE_NOT_FOUND

## End Work Session

### Purpose:
End a work session for an employee.

### Method and path:
`PATCH /api/establishments/:establishmentId/work-sessions/:workSessionId/end`

### Authentication:
Required. Employee authentication required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| workSessionId   | UUID | Yes      |

### Request Body:
| Field     | Type   | Required |
| --------- | ------ | -------- |
| tabletId  | UUID   | No       |
| endReason | string | No       |

### Success:
- Status: `200 Ok`
```json
{
  "message": "Work session ended successfully."
}
```

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 404 ESTABLISHMENT_NOT_FOUND
- 404 WORK_SESSION_NOT_FOUND
- 409 WORK_SESSION_ALREADY_ENDED

### Notes:
- The backend sets `endedAt` to the current UTC timestamp.
- `endedFromTabletId` is recorded if provided.
- Once ended, the employee cannot perform protected worker actions until a new work session is started.
- The work session is never deleted.

## Create Station

### Purpose:
Create a new preparation station for an establishment.

### Method and path:
`POST /api/establishments/:establishmentId/stations`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |

### Request Body:
| Field        | Type    | Required | Validation                                       |
| ------------ | ------- | -------- | ------------------------------------------------ |
| code         | string  | Yes      | Unique within the establishment, 1-50 characters |
| name         | string  | Yes      | 1-100 characters                                 |
| description  | string  | No       | Optional                                         |
| displayOrder | integer | No       | Defaults to `0`                                  |
| isActive     | boolean | No       | Defaults to `true`                               |

### Success:
- Status: `201 Created`
```json
{
  "data": {
    "id": "b53d5d6b-52d7-4b3c-a4dc-74b31d60f4b4",
    "code": "COFFEE",
    "name": "Coffee",
    "description": "Prepares coffee beverages.",
    "displayOrder": 1,
    "isActive": true,
    "createdAt": "2026-08-03T10:20:00Z",
    "updatedAt": "2026-08-03T10:20:00Z"
  }
}
```

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 409 STATION_CODE_ALREADY_EXISTS

### Notes:
- The backend generates the station ID.
- The station code cannot be changed after creation.

## Get Station

### Purpose:
Retrieve a station.

### Method and path:
`GET /api/establishments/:establishmentId/stations/:stationId`

### Authentication:
Required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| stationId       | UUID | Yes      |

### Success:
- Status: `200 Ok`
Returns the station details.

### Errors:
- 401 UNAUTHORIZED
- 404 ESTABLISHMENT_NOT_FOUND
- 404 STATION_NOT_FOUND

## Update Station

### Purpose:
Update a station's configuration.

### Method and path:
`PUT /api/establishments/:establishmentId/stations/:stationId`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| stationId       | UUID | Yes      |

### Request Body:
| Field        | Type    |
| ------------ | ------- |
| name         | string  |
| description  | string  |
| displayOrder | integer |
| isActive     | boolean |

### Success:
- Status: `200 Ok`
Returns the updated station.

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 STATION_NOT_FOUND

### Notes:
- The station code cannot be modified.
- Changes update the `updatedAt` timestamp.

## Deactivate Station

### Purpose:
Deactivate a station so it can no longer receive new work.

### Method and path:
`PATCH /api/establishments/:establishmentId/stations/:stationId/deactivate`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| stationId       | UUID | Yes      |

### Request Body:
| Field        | Type    |
| ------------ | ------- |
| name         | string  |
| description  | string  |
| displayOrder | integer |
| isActive     | boolean |

### Success:
- Status: `200 Ok`
```json
{
  "message": "Station deactivated successfully."
}
```

### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 STATION_NOT_FOUND
- 409 STATION_IN_USE

### Notes:
- The backend sets `isActive` to `false`.
- A station cannot be deactivated while it is referenced by an active routing rule.
- Existing tickets and workflow history continue to reference the station.
- The station record is never deleted.

## Assign Tablet to Station

### Purpose:
Assign a tablet to a station and designate the default employee for that tablet.

### Method and path:
`POST /api/establishments/:establishmentId/tablet-assignments`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |

### Request Body:
| Field             | Type | Required | Validation                                                     |
| ----------------- | ---- | -------- | -------------------------------------------------------------- |
| tabletId          | UUID | Yes      | Must reference an active tablet                                |
| stationId         | UUID | Yes      | Must reference an active station                               |
| defaultEmployeeId | UUID | Yes      | Must reference an active employee                              |
| workSessionId     | UUID | Yes      | Must be an open work session belonging to the default employee |

Example Request
```json
{
  "tabletId": "e5e9e5c4-7b95-4ef7-96e7-2b531d2fd72e",
  "stationId": "9adbf49f-a09d-40b3-9e53-d3cb8b1b85d6",
  "defaultEmployeeId": "4c15b0f4-2d45-43dc-9d95-8d2fdd8dbdd5",
  "workSessionId": "7f3f3eb0-2b7f-4db8-a0d3-0bdb0b8aeea5"
}
```

### Success:
- Status: `201 Created`
```json
{
  "data": {
    "id": "dbd343dc-8db5-4b93-b55d-20d63792eb72",
    "tabletId": "e5e9e5c4-7b95-4ef7-96e7-2b531d2fd72e",
    "stationId": "9adbf49f-a09d-40b3-9e53-d3cb8b1b85d6",
    "defaultEmployeeId": "4c15b0f4-2d45-43dc-9d95-8d2fdd8dbdd5",
    "workSessionId": "7f3f3eb0-2b7f-4db8-a0d3-0bdb0b8aeea5",
    "assignedAt": "2026-08-03T10:30:00Z",
    "endedAt": null
  }
}
```

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 TABLET_NOT_FOUND
- 404 STATION_NOT_FOUND
- 404 EMPLOYEE_NOT_FOUND
- 404 WORK_SESSION_NOT_FOUND
- 409 TABLET_ALREADY_ASSIGNED
- 409 EMPLOYEE_ALREADY_ASSIGNED

### Notes:
- Only one active assignment may exist for a tablet.
- An employee may be the default worker on only one active tablet.
- The referenced work session must be open and belong to the specified employee.

## Get Tablet Assignment

### Purpose:
Retrieve a tablet assignment.

### Method and path:
`GET /api/establishments/:establishmentId/tablet-assignments/:assignmentId`

### Authentication:
Required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| assignmentId    | UUID | Yes      |

### Success:
- Status: `200 Ok`
Returns the tablet assignment details.

### Errors:
- 401 UNAUTHORIZED
- 404 ESTABLISHMENT_NOT_FOUND
- 404 TABLET_ASSIGNMENT_NOT_FOUND

## List Active Tablet Assignments

### Purpose:
Retrieve all active tablet assignments for an establishment.

### Method and path:
`GET /api/establishments/:establishmentId/tablet-assignments`

### Authentication:
Required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |

### Success:
- Status: `200 Ok`
Returns all active tablet assignments.

### Notes:
- Historical assignments may be returned by specifying an optional query parameter such as `?includeEnded=true`.

## End Tablet Assignment

### Purpose:
End an active tablet assignment.

### Method and path:
`PATCH /api/establishments/:establishmentId/tablet-assignments/:assignmentId/end`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| assignmentId    | UUID | Yes      |

### Request Body:
| Field     | Type   | Required |
| --------- | ------ | -------- |
| endReason | string | No       |

### Success:
- Status: `200 Ok`
```json
{
  "message": "Tablet assignment ended successfully."
}
```
### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 TABLET_ASSIGNMENT_NOT_FOUND
- 409 TABLET_ASSIGNMENT_ALREADY_ENDED

### Notes:
- The backend sets `endedAt` to the current UTC timestamp.
- The assignment is never deleted.
- Historical assignments remain available for reporting and auditing.
- Ending an assignment does not end the associated work session.

## Create Table

### Purpose:
Create a new customer table for an establishment.

### Method and path:
`POST /api/establishments/:establishmentId/tables`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |

### Request Body:
| Field       | Type    | Required | Validation                                       |
| ----------- | ------- | -------- | ------------------------------------------------ |
| code        | string  | Yes      | Unique within the establishment, 1-50 characters |
| displayName | string  | Yes      | 1-100 characters                                 |
| notes       | string  | No       | Optional                                         |
| isActive    | boolean | No       | Defaults to `true`                               |

### Success:
- Status: `201 Created`
```json
{
  "data": {
    "id": "9a0d5f2d-cbf5-4d98-baf0-89a5d8f0f8a3",
    "code": "T07",
    "displayName": "Table 7",
    "notes": "Window seating",
    "isActive": true,
    "createdAt": "2026-08-03T11:15:00Z",
    "updatedAt": "2026-08-03T11:15:00Z"
  }
}
```
### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 409 TABLE_CODE_ALREADY_EXISTS

### Notes:
- The backend generates the table ID.
- The table code cannot be changed after creation.

## Get Table

### Purpose:
Retrieve a specific customer table.

### Method and path:
`GET /api/establishments/:establishmentId/tables/:tableId`

### Authentication:
Required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| tableId         | UUID | Yes      |

### Request Body:
| Field       | Type    | Required | Validation                                       |
| ----------- | ------- | -------- | ------------------------------------------------ |
| code        | string  | Yes      | Unique within the establishment, 1-50 characters |
| displayName | string  | Yes      | 1-100 characters                                 |
| notes       | string  | No       | Optional                                         |
| isActive    | boolean | No       | Defaults to `true`                               |

### Success:
- Status: `200 Ok`
Returns the table details.

### Errors:
- 401 UNAUTHORIZED
- 404 ESTABLISHMENT_NOT_FOUND
- 404 TABLE_NOT_FOUND

## Update Table

### Purpose:
Update a customer table's configuration.

### Method and path:
`PUT /api/establishments/:establishmentId/tables/:tableId`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| tableId         | UUID | Yes      |

### Request Body:
| Field       | Type    |
| ----------- | ------- |
| displayName | string  |
| notes       | string  |
| isActive    | boolean |

### Success:
- Status: `200 Ok`
Returns the updated table.

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 TABLE_NOT_FOUND

### Notes:
- The table code cannot be modified.
- Changes update the `updatedAt` timestamp.

## Deactivate Table

### Purpose:
Deactivate a customer table while preserving historical data.

### Method and path:
`PATCH /api/establishments/:establishmentId/tables/:tableId/deactivate`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| tableId         | UUID | Yes      |

### Success:
- Status: `200 Ok`
```json
{
  "message": "Table deactivated successfully."
}
```

### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 TABLE_NOT_FOUND

### Notes:
- The backend sets `isActive` to `false`.
- Deactivated tables cannot be used for new orders or reviews.
- Existing orders and reviews remain linked to the table.
- The table record is never deleted.

## Create Menu Category

### Purpose:
Create a new menu category for an establishment.

### Method and path:
`POST /api/establishments/:establishmentId/menu-categories`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |

### Request Body:
| Field       | Type    | Required | Validation                                       |
| ----------- | ------- | -------- | ------------------------------------------------ |
| code        | string  | Yes      | Unique within the establishment, 1-50 characters |
| name        | string  | Yes      | 1-100 characters                                 |
| description | string  | No       | Optional                                         |
| isActive    | boolean | No       | Defaults to `true`                               |

### Success:
- Status: `201 Created`
```json
{
  "data": {
    "id": "0f10d41d-82df-45dc-96f6-f0e237ad18d2",
    "code": "COFFEE",
    "name": "Coffee",
    "description": "Hot and cold coffee beverages.",
    "isActive": true,
    "createdAt": "2026-08-03T12:00:00Z",
    "updatedAt": "2026-08-03T12:00:00Z"
  }
}
```

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 409 CATEGORY_CODE_ALREADY_EXISTS

### Notes:
- The backend generates the category ID.
- The category code cannot be modified after creation.

## Get Menu Category

### Purpose:
Retrieve a specific menu category.

### Method and path:
`GET /api/establishments/:establishmentId/menu-categories/:categoryId`

### Authentication:
Required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| categoryId      | UUID | Yes      |

### Success:
- Status: `200 Ok`
Returns the menu category details.

### Errors:
- 401 UNAUTHORIZED
- 404 ESTABLISHMENT_NOT_FOUND
- 404 MENU_CATEGORY_NOT_FOUND

## Update Menu Category

### Purpose:
Update a menu category's configuration.

### Method and path:
`PUT /api/establishments/:establishmentId/menu-categories/:categoryId`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| categoryId      | UUID | Yes      |

### Request Body:
| Field       | Type    |
| ----------- | ------- |
| name        | string  |
| description | string  |
| isActive    | boolean |

### Success:
- Status: `200 Ok`
Returns the updated menu category.

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 MENU_CATEGORY_NOT_FOUND

### Notes:
- The category code cannot be modified.
- Updating the category name or description does not modify historical order data.
- The backend updates the `updatedAt` timestamp automatically.

## Deactivate Menu Category

### Purpose:
Deactivate a menu category while preserving historical references.

### Method and path:
`PATCH /api/establishments/:establishmentId/menu-categories/:categoryId/deactivate`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| categoryId      | UUID | Yes      |

### Success:
- Status: `200 Ok`
```json
{
  "message": "Menu category deactivated successfully."
}
```

### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 MENU_CATEGORY_NOT_FOUND
- 409 CATEGORY_IN_USE

### Notes:
- The backend sets `isActive` to `false`.
- Deactivated categories cannot be assigned to new menu items or routing rules.
- Existing menu items, routing rules, orders, and reports continue to reference the category.
- The category record is never deleted.

## Create Menu Item

### Purpose:
Create a new menu item for an establishment.

### Method and path:
`POST /api/establishments/:establishmentId/menu-items`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |

### Request Body:
| Field          | Type    | Required | Validation                                       |
| -------------- | ------- | -------- | ------------------------------------------------ |
| menuCategoryId | UUID    | Yes      | Must belong to the same establishment            |
| code           | string  | Yes      | Unique within the establishment, 1-80 characters |
| name           | string  | Yes      | 1-150 characters                                 |
| description    | string  | No       | Optional                                         |
| isActive       | boolean | No       | Defaults to `true`                               |

### Success:
- Status: `201 Created`
```json
{
  "data": {
    "id": "0f10d41d-82df-45dc-96f6-f0e237ad18d2",
    "menuCategoryId": "71cb9563-12c2-4b85-a849-26bf0a9187fb",
    "code": "ESPRESSO",
    "name": "Espresso",
    "description": "Single espresso shot.",
    "isActive": true,
    "version": 1,
    "createdAt": "2026-08-03T12:15:00Z",
    "updatedAt": "2026-08-03T12:15:00Z"
  }
}
```

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 MENU_CATEGORY_NOT_FOUND
- 409 MENU_ITEM_CODE_ALREADY_EXISTS

### Notes:
- The menu category must belong to the same establishment.
- The backend initializes `version` to `1`.
- The item code cannot be changed after creation.

## Get Menu Item

### Purpose:
Retrieve a specific menu item.

### Method and path:
`GET /api/establishments/:establishmentId/menu-items/:menuItemId`

### Authentication:
Required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| menuItemId      | UUID | Yes      |

### Success:
- Status: `200 Ok`

Returns the menu item details.

### Errors:
- 401 UNAUTHORIZED
- 404 ESTABLISHMENT_NOT_FOUND
- 404 MENU_ITEM_NOT_FOUND

## Update Menu Item

### Purpose:
Update a menu item's current configuration.

### Method and path:
`PUT /api/establishments/:establishmentId/menu-items/:menuItemId`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| menuItemId      | UUID | Yes      |

### Request Body:
| Field          | Type    | Required |
| -------------- | ------- | -------- |
| menuCategoryId | UUID    | No       |
| name           | string  | No       |
| description    | string  | No       |
| isActive       | boolean | No       |
| version        | integer | Yes      |

### Success:
- Status: `200 Ok`

Returns the updated menu item.

### Errors:
- 400 BAD_REQUEST
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 MENU_ITEM_NOT_FOUND
- 409 VERSION_CONFLICT

### Notes:
- The supplied `version` must match the current database version.
- On a successful update, the backend increments the version number.
- The menu category, if changed, must belong to the same establishment.
- Historical `ORDER_LINE` records are never modified when the item name or category changes.
- The item code cannot be modified.

## Deactivate Menu Item

### Purpose:
Deactivate a menu item while preserving historical references.

### Method and path:
`PATCH /api/establishments/:establishmentId/menu-items/:menuItemId/deactivate`

### Authentication:
Required. Administrator privileges required.

### Path Parameters:
| Parameter       | Type | Required |
| --------------- | ---- | -------- |
| establishmentId | UUID | Yes      |
| menuItemId      | UUID | Yes      |

### Success:
- Status: `200 Ok`
```json
{
  "message": "Menu item deactivated successfully."
}
```

### Errors:
- 401 UNAUTHORIZED
- 403 FORBIDDEN
- 404 ESTABLISHMENT_NOT_FOUND
- 404 MENU_ITEM_NOT_FOUND

### Notes:
- The backend sets `isActive` to `false`.
- Deactivated menu items cannot be used in new mappings or routing rules.
- Existing order lines continue to reference the item.
- The menu item is never deleted.

## Create Routing Rule

### Purpose:
Create a routing rule that directs a menu item or menu category to a destination station.

### Method and Path:
`POST /api/establishments/:establishmentId/routing-rules`

### Authentication:
Required. Administrator privileges required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |

### Request Body

| Field | Type | Required | Validation |
|--------|------|----------|------------|
| matchType | string | Yes | `ITEM` or `CATEGORY` |
| menuItemId | UUID | Conditional | Required when `matchType = ITEM` |
| menuCategoryId | UUID | Conditional | Required when `matchType = CATEGORY` |
| destinationStationId | UUID | Yes | Must belong to the establishment |
| priority | integer | Yes | Higher priority takes precedence |
| validFrom | datetime | No | Defaults to current UTC time |
| validTo | datetime | No | Must be later than `validFrom` |

### Example Request

```json
{
  "matchType": "ITEM",
  "menuItemId": "71cb9563-12c2-4b85-a849-26bf0a9187fb",
  "destinationStationId": "9adbf49f-a09d-40b3-9e53-d3cb8b1b85d6",
  "priority": 100
}
```

### Success

**Status:** `201 Created`

```json
{
  "data": {
    "id": "0f10d41d-82df-45dc-96f6-f0e237ad18d2",
    "matchType": "ITEM",
    "menuItemId": "71cb9563-12c2-4b85-a849-26bf0a9187fb",
    "menuCategoryId": null,
    "destinationStationId": "9adbf49f-a09d-40b3-9e53-d3cb8b1b85d6",
    "priority": 100,
    "isActive": true,
    "validFrom": "2026-08-03T12:30:00Z",
    "validTo": null,
    "version": 1,
    "createdAt": "2026-08-03T12:30:00Z",
    "updatedAt": "2026-08-03T12:30:00Z"
  }
}
```

### Errors

- **400 BAD_REQUEST**
  - Missing or invalid fields
  - `matchType` is invalid
  - Both `menuItemId` and `menuCategoryId` supplied
  - Neither `menuItemId` nor `menuCategoryId` supplied
- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 MENU_ITEM_NOT_FOUND**
- **404 MENU_CATEGORY_NOT_FOUND**
- **404 STATION_NOT_FOUND**

### Notes

- The backend sets `createdByEmployeeId` from the authenticated administrator.
- The backend initializes `version` to `1`.
- All referenced entities must belong to the same establishment.

## Get Routing Rule

### Purpose:
Retrieve a routing rule.

### Method and Path:
`GET /api/establishments/:establishmentId/routing-rules/:routingRuleId`

### Authentication:
Required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| routingRuleId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns the routing rule details.

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 ROUTING_RULE_NOT_FOUND**

## Update Routing Rule

### Purpose: 
Update an existing routing rule.

### Method and Path: 
`PUT /api/establishments/:establishmentId/routing-rules/:routingRuleId`

### Authentication: 
Required. Administrator privileges required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| routingRuleId | UUID | Yes |

### Request Body

| Field | Type | Required |
|--------|------|----------|
| destinationStationId | UUID | No |
| priority | integer | No |
| isActive | boolean | No |
| validFrom | datetime | No |
| validTo | datetime | No |
| version | integer | Yes |

### Success

**Status:** `200 OK`

Returns the updated routing rule.

### Errors

- **400 BAD_REQUEST**
- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 ROUTING_RULE_NOT_FOUND**
- **409 VERSION_CONFLICT**

### Notes

- The backend validates the supplied version before updating.
- On a successful update, the backend increments the version.
- Every successful update creates an `AUDIT_EVENT`.
- Existing routed ticket lines continue referencing the rule version that originally routed them.

## Deactivate Routing Rule

### Purpose: 
Deactivate a routing rule so it is no longer used for routing new work.

### Method and Path: 
`PATCH /api/establishments/:establishmentId/routing-rules/:routingRuleId/deactivate`

### Authentication: 
Required. Administrator privileges required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| routingRuleId | UUID | Yes |

### Success

**Status:** `200 OK`

```json
{
  "message": "Routing rule deactivated successfully."
}
```

### Errors

- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 ROUTING_RULE_NOT_FOUND**

### Notes

- The backend sets `isActive` to `false`.
- Existing routed ticket lines remain linked to this routing rule.
- The routing rule is never deleted.

## Receive Input Event

### Purpose
Receive an input event from the simulator, manual testing tool, or future POS integration for processing.

### Method and Path
`POST /api/establishments/:establishmentId/input-events`

### Authentication
Required. Simulator, integration service, or authorized system user.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |

### Request Body

| Field | Type | Required | Validation |
|--------|------|----------|------------|
| sourceType | string | Yes | `SIMULATOR`, `MANUAL`, or `POS` |
| externalEventId | string | No | Source event identifier |
| idempotencyKey | string | Yes | Must be unique within the establishment and source |
| eventType | string | Yes | Event type (e.g. `ORDER_CREATED`, `ORDER_UPDATED`) |
| eventVersion | string | No | Source event version |
| payloadJson | object | Yes | Canonical event payload |
| sourceOccurredAt | datetime | No | Time the event occurred at the source |

### Example Request

```json
{
  "sourceType": "SIMULATOR",
  "idempotencyKey": "sim-123456",
  "eventType": "ORDER_CREATED",
  "payloadJson": {
    "orderNumber": "A102",
    "table": "Table 7"
  },
  "sourceOccurredAt": "2026-08-03T12:30:15Z"
}
```

### Success

**Status:** `202 Accepted`

```json
{
  "data": {
    "id": "db88c48d-f99e-4d8b-a5d6-973d6b93618d",
    "processingStatus": "RECEIVED",
    "receivedAt": "2026-08-03T12:30:17Z"
  }
}
```

### Errors

- **400 BAD_REQUEST**
- Invalid payload or missing required fields
- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 ESTABLISHMENT_NOT_FOUND**
- **409 DUPLICATE_EVENT**

### Notes

- The backend stores the original payload exactly as received.
- The backend generates the correlation ID.
- The event is accepted for asynchronous processing.
- Duplicate idempotency keys are rejected.

## Get Input Event

### Purpose
Retrieve an input event and its processing status.

### Method and Path
`GET /api/establishments/:establishmentId/input-events/:inputEventId`

### Authentication
Required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| inputEventId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns the input event, processing status, timestamps, and failure information if applicable.

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 INPUT_EVENT_NOT_FOUND**

## List Input Events

### Purpose
Retrieve input events for monitoring and diagnostics.

### Method and Path
`GET /api/establishments/:establishmentId/input-events`

### Authentication
Required. Administrator or analyst privileges required.

### Query Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| processingStatus | string | No |
| sourceType | string | No |
| from | datetime | No |
| to | datetime | No |

### Success

**Status:** `200 OK`

Returns a list of matching input events.

### Errors

- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 ESTABLISHMENT_NOT_FOUND**

### Notes

- Supports filtering by processing status, source, and time range.
- Events are returned in descending order of `receivedAt`.

## Get Order

### Purpose

Retrieve the current state of a customer order.

### Method and Path

`GET /api/establishments/:establishmentId/orders/:orderId`

### Authentication

Required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| orderId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns the complete order, including its current preparation status, source information, and associated order lines.

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 ORDER_NOT_FOUND**

### Notes

- Returns the current state of the order.
- Historical input events are retrieved through the Input Event API.

## List Orders

### Purpose

Retrieve customer orders for monitoring and workflow.

### Method and Path

`GET /api/establishments/:establishmentId/orders`

### Authentication

Required.

### Query Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| preparationStatus | string | No |
| businessDate | date | No |
| tableId | UUID | No |
| sourceType | string | No |

### Success

**Status:** `200 OK`

Returns a list of matching orders.

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**

### Notes

- Results may be filtered by preparation status, business date, table, or source.
- Orders are typically sorted by `receivedAt` or `createdAt`.

## Cancel Order

### Purpose

Manually cancel an order when operationally required.

### Method and Path

`PATCH /api/establishments/:establishmentId/orders/:orderId/cancel`

### Authentication

Required. Administrator privileges required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| orderId | UUID | Yes |

### Request Body

| Field | Type | Required |
|--------|------|----------|
| reason | string | Yes |

### Example Request

```json
{
  "reason": "Customer left before preparation."
}
```

### Success

**Status:** `200 OK`

```json
{
  "message": "Order cancelled successfully."
}
```

### Errors

- **400 BAD_REQUEST**
- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 ORDER_NOT_FOUND**
- **409 ORDER_ALREADY_COMPLETED**

### Notes

- The backend updates the order's `preparationStatus` to `CANCELLED`.
- The order is never deleted.
- An `AUDIT_EVENT` is created for the manual cancellation.

## Get Order Line

### Purpose

Retrieve the current state of an order line.

### Method and Path

`GET /api/establishments/:establishmentId/orders/:orderId/lines/:lineId`

### Authentication

Required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| orderId | UUID | Yes |
| lineId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns the current order line, including the source item name, mapped menu item, quantity, modifiers, preparation notes, and status.

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 ORDER_NOT_FOUND**
- **404 ORDER_LINE_NOT_FOUND**

### Notes

- Returns the latest version of the order line.
- Historical source revisions remain available through the associated `INPUT_EVENT` records.

## List Order Lines

### Purpose

Retrieve all order lines belonging to an order.

### Method and Path

`GET /api/establishments/:establishmentId/orders/:orderId/lines`

### Authentication

Required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| orderId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns all order lines for the specified order.

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 ORDER_NOT_FOUND**

### Notes

- Returns both active and inactive order lines.
- Order lines are typically returned in the same sequence they were received from the source.

## Get Station Queue

### Purpose

Retrieve the current work queue for a station.

### Method and Path

`GET /api/establishments/:establishmentId/stations/:stationId/tickets`

### Authentication

Required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| stationId | UUID | Yes |

### Query Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| state | string | No |

### Success

**Status:** `200 OK`

Returns station tickets ordered by:

1. `stationAvailableAt`
2. `id`

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 STATION_NOT_FOUND**

### Notes

- By default, returns active tickets.
- The queue is ordered FIFO.

## Get Station Ticket

### Purpose

Retrieve a station ticket.

### Method and Path

`GET /api/establishments/:establishmentId/station-tickets/:ticketId`

### Authentication

Required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| ticketId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns the current ticket state, timestamps, responsibility, and ticket lines.

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 STATION_TICKET_NOT_FOUND**

## Load WorkQueue

### Purpose
Retrieve the comprehensive work queue state needed by the client when it opens or reloads. This replaces the basic queue list with a rich payload containing the station context, default worker, next available ticket, accepted tickets, and event cursors.

### Method and Path
`GET /api/establishments/:establishmentId/stations/:stationId/tickets`

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| stationId | UUID | Yes |

### Authentication
Required. Employee must have an active work session.

### Request Body
None.

### Success
**Status:** `200 OK`

```json
{
  "station": {
    "id": "station-coffee",
    "name": "Coffee"
  },
  "tablet": {
    "id": "tablet-1",
    "defaultWorker": {
      "id": "employee-peter",
      "name": "Peter"
    }
  },
  "nextTicket": {
    "id": "ticket-1042",
    "version": 3,
    "state": "NEW",
    "tableRef": "Table 7",
    "availableAt": "2026-08-05T18:00:00Z",
    "items": []
  },
  "acceptedTickets": [],
  "quickSwitchCandidates": [
    {
      "id": "employee-marc",
      "name": "Marc"
    }
  ],
  "queueVersion": 12,
  "eventCursor": "event-500"
}
```

## Accept Next Ticket

### Purpose

Accept the next available ticket in a station's queue. Updated to support unified normal and quick-switch acceptance, relying on the expectedTicketId to prevent race conditions.

### Method and Path

`POST /api/establishments/:establishmentId/stations/:stationId/tickets/next/accept`

### Authentication

Required. Employee must have an active work session.

### Headers

- Idempotency-Key: unique-action-id (Required)

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| stationId | UUID | Yes |

### Request Body

| Field | Type | Required |
|--------|------|----------|
| expectedTicketId | UUID | Yes |
| expectedVersion | integer | Yes |
| actingEmployeeId | UUID | Yes |

Example:
```json
{
  "expectedTicketId": "ticket-1042",
  "expectedVersion": 3,
  "actingEmployeeId": "employee-marc"
}
```

### Success

**Status:** `200 OK`
```json
{
  "acceptedTicket": {
    "id": "ticket-1042",
    "version": 4,
    "state": "ACCEPTED"
  },
  "responsibility": {
    "employeeId": "employee-marc",
    "employeeName": "Marc",
    "identityMethod": "QUICK_SWITCH_NO_CREDENTIAL"
  },
  "nextTicket": null,
  "queueVersion": 13,
  "correlationId": "correlation-123"
}
```

### Errors

- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 STATION_NOT_FOUND**
- **409 NO_AVAILABLE_TICKETS**
- **409 STALE_QUEUE**

### Notes

- The backend locks the expected ticket and verifies the supplied version.
- If the queue has changed, no ticket is accepted.
- The client must refresh the queue before retrying.
- The `expectedTicketId` prevents the backend from silently accepting a different ticket if the queue has changed.
- If validation fails due to a queue change, the client must refresh the queue before retrying.

## Accept Ticket

### Purpose

Accept a specific station ticket.

### Method and Path

`POST /api/establishments/:establishmentId/station-tickets/:ticketId/accept`

### Authentication

Required. Employee must have an active work session.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| ticketId | UUID | Yes |

### Request Body

| Field | Type | Required |
|--------|------|----------|
| version | integer | Yes |

### Success

**Status:** `200 OK`

Returns the updated station ticket.

### Errors

- **401 UNAUTHORIZED**
- **404 STATION_TICKET_NOT_FOUND**
- **409 TICKET_ALREADY_ACCEPTED**
- **409 VERSION_CONFLICT**

### Notes

- The supplied version must match the current ticket version.
- The authenticated employee becomes the current responsible worker.

## Complete Ticket

### Purpose

Mark a station ticket as completed. Updated to enforce concurrency checks on the ticket version and verify that the acting employee is still responsible.

### Method and Path

`PATCH /api/establishments/:establishmentId/station-tickets/:ticketId/complete`

### Authentication

Required. Employee must currently own the ticket and have an open WorkSession, or have administrator privileges.

### Headers
*   **Idempotency-Key**: `unique-action-id` (Required)

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| ticketId | UUID | Yes |

### Request Body

| Field | Type | Required |
|--------|------|----------|
| expectedVersion | integer | Yes |
| expectedResponsibleEmployeeId | UUID | Yes |

Example:
```json
{
  "expectedVersion": 4,
  "expectedResponsibleEmployeeId": "employee-marc"
}
```

### Success

**Status:** `200 OK`

```json
{
  "completedTicket": {
    "id": "ticket-1042",
    "version": 5,
    "state": "COMPLETED",
    "completedAt": "2026-08-05T18:05:00Z"
  },
  "queueVersion": 14,
  "correlationId": "correlation-124"
}
```

### Errors

- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 STATION_TICKET_NOT_FOUND**
- **409 VERSION_CONFLICT**
- **409 INVALID_TICKET_STATE**

### Notes

- Sets `completedAt`.
- Updates the ticket state to `COMPLETED`.
- If all required station tickets for the order are complete, the parent order is also marked `COMPLETE`.
* The backend verifies that the employee is still responsible, has an open WorkSession, and is completing the expected ticket version.
* If validation fails, the ticket remains accepted.

## SSE Live Updates (New Endpoint)

### Purpose
Maintain an open Server-Sent Events (SSE) connection to push real-time changes to the client after the initial WorkQueue load.

### Method and Path
`GET /api/establishments/:establishmentId/stations/:stationId/events`

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| stationId | UUID | Yes |

### Authentication
Required.

### Request Body
None.

### Connection Behavior
The connection stays open and pushes events as they occur. Clients should use the `GET` Load WorkQueue endpoint to establish the baseline truth, and this SSE endpoint to process subsequent changes. If an event is missed or the connection drops, the client must reload the authoritative queue via the `GET` WorkQueue endpoint.

### Example Event Payload
```json
{
  "eventId": "event-501",
  "eventType": "station.ticket.created",
  "timestamp": "2026-08-05T18:06:00Z",
  "stationId": "station-coffee",
  "ticketId": "ticket-1043",
  "ticketVersion": 1,
  "ticket": {}
}
```

### Supported Event Types
*   Ticket created
*   Ticket accepted
*   Ticket changed
*   Ticket completed
*   Ticket cancelled
*   Ticket reopened

## 5. Accept Specific Ticket

### Purpose
Accept a specific station ticket bypassing the standard queue order. 

### Method and Path
`POST /api/establishments/:establishmentId/station-tickets/:ticketId/accept`

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| ticketId | UUID | Yes |

### Authentication Requirements
**Strictly Restricted.** This endpoint must *not* be used by normal workers, as it allows queue skipping. It should be restricted entirely to manager/admin recovery operations. If not currently needed for administrative recovery, this endpoint should be removed from active routing.

### Request Body
None.

## Reopen Ticket

### Purpose

Reopen a completed station ticket.

### Method and Path

`PATCH /api/establishments/:establishmentId/station-tickets/:ticketId/reopen`

### Authentication

Required. Administrator privileges required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| ticketId | UUID | Yes |

### Request Body

| Field | Type | Required |
|--------|------|----------|
| reason | string | Yes |

### Success

**Status:** `200 OK`

```json
{
  "message": "Station ticket reopened successfully."
}
```

### Errors

- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 STATION_TICKET_NOT_FOUND**
- **409 INVALID_TICKET_STATE**

### Notes

- Sets `lastReopenedAt`.
- Changes the ticket state from `COMPLETED` back to `ACCEPTED`.
- Creates a `WORKFLOW_EVENT` and `AUDIT_EVENT`.

## Get Station Ticket Line

### Purpose

Retrieve a station ticket line and its routing information.

### Method and Path

`GET /api/establishments/:establishmentId/station-ticket-lines/:ticketLineId`

### Authentication

Required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| ticketLineId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns the station ticket line, including the linked order line, routed quantity, routing rule used, and current routing status.

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 STATION_TICKET_LINE_NOT_FOUND**

### Notes

- Returns both active and historical routing information.
- The routing rule may be `null` when the placement was created through an authorized manual routing operation.

## List Station Ticket Lines

### Purpose

Retrieve all order lines assigned to a station ticket.

### Method and Path

`GET /api/establishments/:establishmentId/station-tickets/:ticketId/lines`

### Authentication

Required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| ticketId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns all station ticket lines associated with the specified station ticket.

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 STATION_TICKET_NOT_FOUND**

### Notes

- Returns active and removed ticket lines.
- Removed placements include `removedAt` and `removalReason`.
- Lines are returned in the order they were added to the ticket.

## Get Ticket Responsibility

### Purpose

Retrieve a responsibility record for a station ticket.

### Method and Path

`GET /api/establishments/:establishmentId/ticket-responsibilities/:responsibilityId`

### Authentication

Required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| responsibilityId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns the responsibility interval, including the assigned employee, work session, assignment type, identity method, timestamps, and related workflow events.

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 TICKET_RESPONSIBILITY_NOT_FOUND**

### Notes

- Returns both active and historical responsibility intervals.

## List Ticket Responsibilities

### Purpose

Retrieve the responsibility history for a station ticket.

### Method and Path

`GET /api/establishments/:establishmentId/station-tickets/:ticketId/responsibilities`

### Authentication

Required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| ticketId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns all responsibility intervals for the specified station ticket, ordered by `startedAt`.

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 STATION_TICKET_NOT_FOUND**

### Notes

- Includes the current responsibility interval when one exists.
- Historical intervals are preserved and never modified.

## Reassign Ticket

### Purpose

Transfer responsibility for a station ticket from the current employee to another employee.

### Method and Path

`PATCH /api/establishments/:establishmentId/station-tickets/:ticketId/reassign`

### Authentication

Required. Administrator privileges required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| ticketId | UUID | Yes |

### Request Body

| Field | Type | Required |
|--------|------|----------|
| employeeId | UUID | Yes |
| workSessionId | UUID | Yes |
| reason | string | Yes |

### Example Request

```json
{
  "employeeId": "4c15b0f4-2d45-43dc-9d95-8d2fdd8dbdd5",
  "workSessionId": "7f3f3eb0-2b7f-4db8-a0d3-0bdb0b8aeea5",
  "reason": "Employee requested assistance."
}
```

### Success

**Status:** `200 OK`

```json
{
  "message": "Ticket reassigned successfully."
}
```

### Errors

- **400 BAD_REQUEST**
- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 STATION_TICKET_NOT_FOUND**
- **404 EMPLOYEE_NOT_FOUND**
- **404 WORK_SESSION_NOT_FOUND**
- **409 EMPLOYEE_NOT_ON_SHIFT**
- **409 NO_ACTIVE_RESPONSIBILITY**

### Notes

- The current responsibility interval is closed by setting `endedAt`.
- A new responsibility interval is created for the new employee.
- The new employee must have an active work session.
- The station ticket's `currentResponsibilityId` is updated.
- A `WORKFLOW_EVENT` and `AUDIT_EVENT` are created automatically.

## Get Workflow Event

### Purpose

Retrieve a workflow event for a station ticket.

### Method and Path

`GET /api/establishments/:establishmentId/workflow-events/:workflowEventId`

### Authentication

Required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| workflowEventId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns the workflow event, including its event type, actor information, state transition, timestamps, and related entities.

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 WORKFLOW_EVENT_NOT_FOUND**

### Notes

- Workflow events are immutable.
- Events cannot be modified or deleted after creation.

## List Workflow Events

### Purpose

Retrieve the workflow history for a station ticket.

### Method and Path

`GET /api/establishments/:establishmentId/station-tickets/:ticketId/workflow-events`

### Authentication

Required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| ticketId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns all workflow events for the specified station ticket, ordered by `occurredAt`.

### Errors

- **401 UNAUTHORIZED**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 STATION_TICKET_NOT_FOUND**

### Notes

- Returns the complete workflow history for the ticket.
- Events are returned in chronological order.

## List Workflow Events by Tablet

### Purpose

Retrieve workflow events associated with a tablet for diagnostics or recovery.

### Method and Path

`GET /api/establishments/:establishmentId/tablets/:tabletId/workflow-events`

### Authentication

Required. Administrator privileges required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| tabletId | UUID | Yes |

### Query Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| from | datetime | No |
| to | datetime | No |

### Success

**Status:** `200 OK`

Returns workflow events associated with the specified tablet.

### Errors

- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 TABLET_NOT_FOUND**

### Notes

- Results are ordered by `occurredAt`.
- Intended for operational recovery and troubleshooting.

## Get Audit Event

### Purpose

Retrieve a specific audit event.

### Method and Path

`GET /api/establishments/:establishmentId/audit-events/:auditEventId`

### Authentication

Required. Administrator privileges required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| auditEventId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns the audit event, including the actor, action performed, affected entity, timestamps, and recorded changes.

### Errors

- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 AUDIT_EVENT_NOT_FOUND**

### Notes

- Audit events are immutable.
- Events cannot be modified or deleted.

## List Audit Events

### Purpose

Retrieve audit events for an establishment.

### Method and Path

`GET /api/establishments/:establishmentId/audit-events`

### Authentication

Required. Administrator privileges required.

### Query Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| actorEmployeeId | UUID | No |
| action | string | No |
| entityType | string | No |
| entityId | UUID | No |
| from | datetime | No |
| to | datetime | No |

### Success

**Status:** `200 OK`

Returns audit events matching the supplied filters.

### Errors

- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 ESTABLISHMENT_NOT_FOUND**

### Notes

- Results are ordered by `occurredAt` in descending order.
- Supports filtering by actor, action, affected entity, and time range.
- Intended for administrative review, compliance, and troubleshooting.

## Submit Review

### Purpose

Submit a guest review for a bar table.

### Method and Path

`POST /api/establishments/:establishmentId/reviews`

### Authentication

Not required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |

### Request Body

| Field | Type | Required | Validation |
|--------|------|----------|------------|
| barTableId | UUID | Yes | Must belong to the establishment |
| overallRating | integer | Yes | 1-5 |
| commentText | string | No | Optional |
| privacyNoticeVersion | string | Yes | Version accepted by the guest |
| submissionKey | string | Yes | Single-use submission key |

### Example Request

```json
{
  "barTableId": "5fa08c44-24c4-4c91-8af2-2f0d65d245f3",
  "overallRating": 5,
  "commentText": "Excellent service!",
  "privacyNoticeVersion": "1.0",
  "submissionKey": "QR-abc123xyz"
}
```

### Success

**Status:** `201 Created`

```json
{
  "data": {
    "id": "de0b6a2f-5f89-4a3d-8c6e-2bbaadf04d5b",
    "status": "ACTIVE",
    "submittedAt": "2026-08-03T19:15:00Z"
  }
}
```

### Errors

- **400 BAD_REQUEST**
- Invalid rating or missing required fields
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 BAR_TABLE_NOT_FOUND**
- **409 DUPLICATE_SUBMISSION**

### Notes

- The backend hashes the submission key before storing it.
- The backend attempts to match the review to an order.
- Matching is performed automatically after submission.

## Get Review

### Purpose

Retrieve a review.

### Method and Path

`GET /api/establishments/:establishmentId/reviews/:reviewId`

### Authentication

Required. Administrator or analyst privileges required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| reviewId | UUID | Yes |

### Success

**Status:** `200 OK`

Returns the review, including its match status and moderation status.

### Errors

- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 REVIEW_NOT_FOUND**

## List Reviews

### Purpose

Retrieve reviews for an establishment.

### Method and Path

`GET /api/establishments/:establishmentId/reviews`

### Authentication

Required. Administrator or analyst privileges required.

### Query Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| status | string | No |
| matchStatus | string | No |
| overallRating | integer | No |
| from | datetime | No |
| to | datetime | No |

### Success

**Status:** `200 OK`

Returns reviews matching the supplied filters.

### Errors

- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 ESTABLISHMENT_NOT_FOUND**

### Notes

- Results are ordered by `submittedAt` in descending order.
- Supports filtering by moderation status, match status, rating, and date range.

## Moderate Review

### Purpose

Update the visibility status of a review.

### Method and Path

`PATCH /api/establishments/:establishmentId/reviews/:reviewId/moderate`

### Authentication

Required. Administrator privileges required.

### Path Parameters

| Parameter | Type | Required |
|-----------|------|----------|
| establishmentId | UUID | Yes |
| reviewId | UUID | Yes |

### Request Body

| Field | Type | Required |
|--------|------|----------|
| status | string | Yes |
| reason | string | Yes |

### Example Request

```json
{
  "status": "HIDDEN",
  "reason": "Contains inappropriate language."
}
```

### Success

**Status:** `200 OK`

```json
{
  "message": "Review updated successfully."
}
```

### Errors

- **400 BAD_REQUEST**
- **401 UNAUTHORIZED**
- **403 FORBIDDEN**
- **404 ESTABLISHMENT_NOT_FOUND**
- **404 REVIEW_NOT_FOUND**

### Notes

- Valid statuses are `ACTIVE`, `HIDDEN`, and `MODERATED`.
- Moderation actions automatically create an `AUDIT_EVENT`.
- The review is never deleted.