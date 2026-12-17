# Real-Time Event Contract

## Station Ticket Created

### Purpose

Sent when a new station ticket is created and enters a station queue.

### Event Name

`station.ticket.created`

### Recipients

- All tablets currently assigned to the destination station.

### Payload

```json
{
  "event": "station.ticket.created",
  "timestamp": "2026-08-03T16:32:14Z",
  "correlationId": "1dcfe682-c853-4b64-8a2d-f22ec74f4eaf",
  "stationId": "2cb44e92-3b4f-4217-b9ab-a8b0dd1b8d7d",
  "ticket": {
    "id": "0d6bcdf5-0892-48b6-9896-58d6847d8d0d",
    "orderId": "8d851ef5-a6c6-43c7-8e40-d72e867ecdf6",
    "table": "Table 7",
    "state": "NEW",
    "availableAt": "2026-08-03T16:32:13Z",
    "lines": [
      {
        "id": "8b49...",
        "item": "Cappuccino",
        "quantity": 2,
        "modifiers": ["Oat Milk"]
      }
    ]
  }
}
```

---

## Station Ticket Accepted

### Purpose

Sent when a worker accepts a station ticket.

### Event Name

`station.ticket.accepted`

### Recipients

- All tablets assigned to the station.

### Payload

```json
{
  "event": "station.ticket.accepted",
  "timestamp": "2026-08-03T16:33:22Z",
  "ticketId": "0d6bcdf5-0892-48b6-9896-58d6847d8d0d",
  "employeeId": "c72c...",
  "employeeName": "Marc",
  "state": "ACCEPTED"
}
```

---

## Station Ticket Updated

### Purpose

Sent when the POS or simulator updates an existing ticket (quantity, modifiers, etc.).

### Event Name

`station.ticket.updated`

### Recipients

- All tablets assigned to the station.

### Payload

```json
{
  "event": "station.ticket.updated",
  "timestamp": "2026-08-03T16:34:08Z",
  "ticketId": "0d6bcdf5-0892-48b6-9896-58d6847d8d0d",
  "reason": "LINE_CHANGED",
  "version": 2,
  "lines": [
    {
      "id": "8b49...",
      "item": "Cappuccino",
      "quantity": 3
    }
  ]
}
```

---

## Station Ticket Completed

### Purpose

Sent when a ticket has been completed.

### Event Name

`station.ticket.completed`

### Recipients

- All tablets assigned to the station.

### Payload

```json
{
  "event": "station.ticket.completed",
  "timestamp": "2026-08-03T16:36:51Z",
  "ticketId": "0d6bcdf5-0892-48b6-9896-58d6847d8d0d",
  "completedBy": {
    "employeeId": "c72c...",
    "name": "Marc"
  }
}
```

---

## Station Ticket Reopened

### Purpose

Sent when a manager reopens a completed ticket.

### Event Name

`station.ticket.reopened`

### Recipients

- All tablets assigned to the station.

### Payload

```json
{
  "event": "station.ticket.reopened",
  "timestamp": "2026-08-03T16:38:11Z",
  "ticketId": "0d6bcdf5-0892-48b6-9896-58d6847d8d0d",
  "reason": "Manager Correction"
}
```

---

## Station Ticket Cancelled

### Purpose

Sent when a ticket is cancelled.

### Event Name

`station.ticket.cancelled`

### Recipients

- All tablets assigned to the station.

### Payload

```json
{
  "event": "station.ticket.cancelled",
  "timestamp": "2026-08-03T16:39:45Z",
  "ticketId": "0d6bcdf5-0892-48b6-9896-58d6847d8d0d",
  "reason": "Order Cancelled"
}
```

---

## Tablet Assignment Changed

### Purpose

Sent when a tablet is assigned to a different station or default worker.

### Event Name

`tablet.assignment.changed`

### Recipients

- The affected tablet.

### Payload

```json
{
  "event": "tablet.assignment.changed",
  "tabletId": "ad82...",
  "stationId": "coffee",
  "defaultEmployeeId": "c72c..."
}
```

---

## Review Submitted

### Purpose

Sent to the management dashboard when a guest submits a review.

### Event Name

`review.created`

### Recipients

- Management dashboard.

### Payload

```json
{
  "event": "review.created",
  "reviewId": "e38c...",
  "table": "Table 7",
  "rating": 4,
  "matchedOrderId": "8d851ef5..."
}
```