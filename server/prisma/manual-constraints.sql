-- Manual constraints for the Bar Management System schema.
--
-- Prisma's schema.prisma cannot express partial unique indexes (UNIQUE ...
-- WHERE ...) or table CHECK constraints directly. Each one below is
-- referenced by a comment at the relevant model in prisma/schema.prisma.

-- 04 · EMPLOYEE_ROLE — at most one active role assignment per (employee, role)
CREATE UNIQUE INDEX IF NOT EXISTS employee_role_active_uq
  ON employee_role (employee_id, role_id)
  WHERE revoked_at IS NULL;

-- 06 · WORK_SESSION — at most one open work session per employee
CREATE UNIQUE INDEX IF NOT EXISTS work_session_open_uq
  ON work_session (employee_id)
  WHERE ended_at IS NULL;

-- 08 · TABLET_STATION_ASSIGNMENT — one active assignment per tablet,
-- and one employee may be the active default on only one tablet
CREATE UNIQUE INDEX IF NOT EXISTS tsa_active_tablet_uq
  ON tablet_station_assignment (tablet_id)
  WHERE ended_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS tsa_active_default_employee_uq
  ON tablet_station_assignment (default_employee_id)
  WHERE ended_at IS NULL;

-- 12 · ROUTING_RULE — exactly one of menu_item_id / menu_category_id is set
ALTER TABLE routing_rule
  ADD CONSTRAINT routing_rule_item_xor_category
  CHECK ((menu_item_id IS NOT NULL) <> (menu_category_id IS NOT NULL));

-- 15 · ORDER_LINE — active quantity must be positive
ALTER TABLE order_line
  ADD CONSTRAINT order_line_quantity_positive
  CHECK (quantity > 0);

-- 16 · STATION_TICKET — at most one active (NEW/ACCEPTED) ticket per
-- (order, station)
CREATE UNIQUE INDEX IF NOT EXISTS station_ticket_active_uq
  ON station_ticket (bar_order_id, station_id)
  WHERE current_state IN ('NEW', 'ACCEPTED');

-- 17 · STATION_TICKET_LINE — at most one active placement per order line
CREATE UNIQUE INDEX IF NOT EXISTS stl_active_order_line_uq
  ON station_ticket_line (order_line_id)
  WHERE removed_at IS NULL;

-- 18 · TICKET_RESPONSIBILITY — at most one open responsibility per ticket
CREATE UNIQUE INDEX IF NOT EXISTS ticket_responsibility_open_uq
  ON ticket_responsibility (station_ticket_id)
  WHERE ended_at IS NULL;

-- SORT_FIELD_ASSIGNMENT — at most one open assignment per order, and per field
CREATE UNIQUE INDEX IF NOT EXISTS sort_field_assignment_open_order_uq
  ON sort_field_assignment (bar_order_id)
  WHERE cleared_at IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS sort_field_assignment_open_field_uq
  ON sort_field_assignment (sort_field_id)
  WHERE cleared_at IS NULL;