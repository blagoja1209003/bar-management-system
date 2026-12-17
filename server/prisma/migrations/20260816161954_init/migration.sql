-- CreateTable
CREATE TABLE "establishment" (
    "id" UUID NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "iana_time_zone" VARCHAR(100) NOT NULL,
    "business_day_cutoff" TIME NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "establishment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employee" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "employee_number" VARCHAR(50) NOT NULL,
    "username" VARCHAR(80) NOT NULL,
    "first_name" VARCHAR(100) NOT NULL,
    "last_name" VARCHAR(100) NOT NULL,
    "display_name" VARCHAR(150) NOT NULL,
    "email" VARCHAR(254),
    "worker_credential_type" VARCHAR(20) NOT NULL,
    "worker_secret_hash" VARCHAR(255) NOT NULL,
    "management_password_hash" VARCHAR(255),
    "management_access_status" VARCHAR(30) NOT NULL DEFAULT 'NONE',
    "failed_login_count" INTEGER NOT NULL DEFAULT 0,
    "locked_until" TIMESTAMPTZ,
    "auth_version" INTEGER NOT NULL DEFAULT 1,
    "activation_token_hash" VARCHAR(255),
    "activation_token_expires_at" TIMESTAMPTZ,
    "reset_token_hash" VARCHAR(255),
    "reset_token_expires_at" TIMESTAMPTZ,
    "last_login_at" TIMESTAMPTZ,
    "status" VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "employee_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "role" (
    "id" UUID NOT NULL,
    "code" VARCHAR(40) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "employee_role" (
    "id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "role_id" UUID NOT NULL,
    "granted_by_employee_id" UUID,
    "granted_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revoked_at" TIMESTAMPTZ,
    "reason" TEXT,

    CONSTRAINT "employee_role_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tablet" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "device_code" VARCHAR(100) NOT NULL,
    "display_name" VARCHAR(100) NOT NULL,
    "registration_key_hash" VARCHAR(255) NOT NULL,
    "status" VARCHAR(30) NOT NULL DEFAULT 'PENDING',
    "registered_at" TIMESTAMPTZ,
    "last_seen_at" TIMESTAMPTZ,
    "revoked_at" TIMESTAMPTZ,
    "revocation_reason" VARCHAR(200),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "tablet_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_session" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "started_from_tablet_id" UUID,
    "ended_from_tablet_id" UUID,
    "start_identity_method" VARCHAR(40) NOT NULL,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ,
    "end_reason" VARCHAR(200),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "correlation_id" UUID NOT NULL,

    CONSTRAINT "work_session_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "station" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "station_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tablet_station_assignment" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "tablet_id" UUID NOT NULL,
    "station_id" UUID NOT NULL,
    "default_employee_id" UUID NOT NULL,
    "work_session_id" UUID NOT NULL,
    "assigned_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ,
    "end_reason" VARCHAR(200),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "correlation_id" UUID NOT NULL,

    CONSTRAINT "tablet_station_assignment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bar_table" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "display_name" VARCHAR(100) NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "notes" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "bar_table_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_category" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "code" VARCHAR(50) NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "menu_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_item" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "menu_category_id" UUID NOT NULL,
    "code" VARCHAR(80) NOT NULL,
    "name" VARCHAR(150) NOT NULL,
    "description" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "menu_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "routing_rule" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "menu_item_id" UUID,
    "menu_category_id" UUID,
    "destination_station_id" UUID NOT NULL,
    "created_by_employee_id" UUID NOT NULL,
    "match_type" VARCHAR(20) NOT NULL,
    "priority" INTEGER NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "valid_from" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "valid_to" TIMESTAMPTZ,
    "version" INTEGER NOT NULL DEFAULT 1,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "routing_rule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "input_event" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "bar_order_id" UUID,
    "source_type" VARCHAR(30) NOT NULL,
    "external_event_id" VARCHAR(200),
    "idempotency_key" VARCHAR(255) NOT NULL,
    "event_type" VARCHAR(50) NOT NULL,
    "event_version" VARCHAR(80),
    "payload_json" JSONB NOT NULL,
    "source_occurred_at" TIMESTAMPTZ,
    "received_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "processed_at" TIMESTAMPTZ,
    "processing_status" VARCHAR(30) NOT NULL DEFAULT 'RECEIVED',
    "failure_code" VARCHAR(100),
    "failure_reason" TEXT,
    "retry_count" INTEGER NOT NULL DEFAULT 0,
    "correlation_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "input_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bar_order" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "bar_table_id" UUID,
    "source_type" VARCHAR(30) NOT NULL,
    "external_order_id" VARCHAR(200),
    "external_check_reference" VARCHAR(200),
    "source_table_reference" VARCHAR(150),
    "source_created_at" TIMESTAMPTZ NOT NULL,
    "received_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "business_date" DATE NOT NULL,
    "source_status" VARCHAR(40) NOT NULL,
    "preparation_status" VARCHAR(40) NOT NULL DEFAULT 'PENDING',
    "last_source_version" VARCHAR(80),
    "last_source_sequence" BIGINT,
    "version" INTEGER NOT NULL DEFAULT 1,
    "correlation_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "completed_at" TIMESTAMPTZ,

    CONSTRAINT "bar_order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "order_line" (
    "id" UUID NOT NULL,
    "bar_order_id" UUID NOT NULL,
    "mapped_menu_item_id" UUID,
    "external_line_id" VARCHAR(200) NOT NULL,
    "external_item_id" VARCHAR(200),
    "source_item_name" VARCHAR(255) NOT NULL,
    "quantity" DECIMAL(10,3) NOT NULL,
    "modifiers_json" JSONB,
    "preparation_notes" TEXT,
    "source_status" VARCHAR(40) NOT NULL DEFAULT 'ACTIVE',
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "source_created_at" TIMESTAMPTZ,
    "source_updated_at" TIMESTAMPTZ,
    "source_version" VARCHAR(80),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "version" INTEGER NOT NULL DEFAULT 1,

    CONSTRAINT "order_line_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "station_ticket" (
    "id" UUID NOT NULL,
    "bar_order_id" UUID NOT NULL,
    "station_id" UUID NOT NULL,
    "current_responsibility_id" UUID,
    "current_state" VARCHAR(40) NOT NULL DEFAULT 'NEW',
    "priority" INTEGER,
    "station_available_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "first_accepted_at" TIMESTAMPTZ,
    "completed_at" TIMESTAMPTZ,
    "cancelled_at" TIMESTAMPTZ,
    "last_reopened_at" TIMESTAMPTZ,
    "version" INTEGER NOT NULL DEFAULT 1,
    "correlation_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "state_reason" TEXT,
    "is_required" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "station_ticket_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "station_ticket_line" (
    "id" UUID NOT NULL,
    "station_ticket_id" UUID NOT NULL,
    "order_line_id" UUID NOT NULL,
    "routing_rule_id" UUID,
    "routed_quantity" DECIMAL(10,3) NOT NULL,
    "added_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "removed_at" TIMESTAMPTZ,
    "removal_reason" VARCHAR(200),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "correlation_id" UUID NOT NULL,

    CONSTRAINT "station_ticket_line_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ticket_responsibility" (
    "id" UUID NOT NULL,
    "station_ticket_id" UUID NOT NULL,
    "employee_id" UUID NOT NULL,
    "work_session_id" UUID NOT NULL,
    "tablet_id" UUID,
    "assigned_by_employee_id" UUID,
    "assignment_type" VARCHAR(30) NOT NULL,
    "identity_method" VARCHAR(40) NOT NULL,
    "reason" TEXT,
    "started_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ended_at" TIMESTAMPTZ,
    "start_workflow_event_id" UUID NOT NULL,
    "end_workflow_event_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "correlation_id" UUID NOT NULL,

    CONSTRAINT "ticket_responsibility_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_event" (
    "id" UUID NOT NULL,
    "station_ticket_id" UUID NOT NULL,
    "input_event_id" UUID,
    "employee_id" UUID,
    "work_session_id" UUID,
    "tablet_id" UUID,
    "station_id" UUID,
    "causation_event_id" UUID,
    "event_type" VARCHAR(50) NOT NULL,
    "identity_method" VARCHAR(40),
    "previous_state" VARCHAR(40),
    "new_state" VARCHAR(40),
    "reason" TEXT,
    "metadata_json" JSONB,
    "idempotency_key" VARCHAR(255) NOT NULL,
    "occurred_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "source_occurred_at" TIMESTAMPTZ,
    "correlation_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "workflow_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "audit_event" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "actor_employee_id" UUID,
    "action" VARCHAR(80) NOT NULL,
    "affected_entity_type" VARCHAR(80) NOT NULL,
    "affected_entity_id" UUID,
    "old_values_json" JSONB,
    "new_values_json" JSONB,
    "reason" TEXT,
    "ip_address" VARCHAR(64),
    "user_agent" TEXT,
    "occurred_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "correlation_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "metadata_json" JSONB,

    CONSTRAINT "audit_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "review" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "bar_table_id" UUID NOT NULL,
    "matched_order_id" UUID,
    "overall_rating" SMALLINT NOT NULL,
    "comment_text" TEXT,
    "privacy_notice_version" VARCHAR(40) NOT NULL,
    "submission_key_hash" VARCHAR(255) NOT NULL,
    "match_status" VARCHAR(30) NOT NULL,
    "match_method" VARCHAR(40),
    "match_confidence" DECIMAL(5,4),
    "submitted_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" VARCHAR(30) NOT NULL DEFAULT 'ACTIVE',
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "review_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "idempotency_key" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "route" VARCHAR(200) NOT NULL,
    "key" VARCHAR(255) NOT NULL,
    "response_status" INTEGER NOT NULL,
    "response_body" JSONB NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "idempotency_key_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "establishment_code_key" ON "establishment"("code");

-- CreateIndex
CREATE UNIQUE INDEX "employee_username_key" ON "employee"("username");

-- CreateIndex
CREATE UNIQUE INDEX "employee_email_key" ON "employee"("email");

-- CreateIndex
CREATE INDEX "employee_establishment_id_idx" ON "employee"("establishment_id");

-- CreateIndex
CREATE UNIQUE INDEX "role_code_key" ON "role"("code");

-- CreateIndex
CREATE INDEX "employee_role_employee_id_idx" ON "employee_role"("employee_id");

-- CreateIndex
CREATE INDEX "employee_role_role_id_idx" ON "employee_role"("role_id");

-- CreateIndex
CREATE INDEX "tablet_establishment_id_idx" ON "tablet"("establishment_id");

-- CreateIndex
CREATE UNIQUE INDEX "tablet_establishment_id_device_code_key" ON "tablet"("establishment_id", "device_code");

-- CreateIndex
CREATE INDEX "work_session_establishment_id_idx" ON "work_session"("establishment_id");

-- CreateIndex
CREATE INDEX "work_session_employee_id_idx" ON "work_session"("employee_id");

-- CreateIndex
CREATE INDEX "station_establishment_id_idx" ON "station"("establishment_id");

-- CreateIndex
CREATE UNIQUE INDEX "station_establishment_id_code_key" ON "station"("establishment_id", "code");

-- CreateIndex
CREATE INDEX "tablet_station_assignment_establishment_id_idx" ON "tablet_station_assignment"("establishment_id");

-- CreateIndex
CREATE INDEX "tablet_station_assignment_tablet_id_idx" ON "tablet_station_assignment"("tablet_id");

-- CreateIndex
CREATE INDEX "tablet_station_assignment_station_id_idx" ON "tablet_station_assignment"("station_id");

-- CreateIndex
CREATE INDEX "bar_table_establishment_id_idx" ON "bar_table"("establishment_id");

-- CreateIndex
CREATE UNIQUE INDEX "bar_table_establishment_id_code_key" ON "bar_table"("establishment_id", "code");

-- CreateIndex
CREATE INDEX "menu_category_establishment_id_idx" ON "menu_category"("establishment_id");

-- CreateIndex
CREATE UNIQUE INDEX "menu_category_establishment_id_code_key" ON "menu_category"("establishment_id", "code");

-- CreateIndex
CREATE INDEX "menu_item_establishment_id_idx" ON "menu_item"("establishment_id");

-- CreateIndex
CREATE INDEX "menu_item_menu_category_id_idx" ON "menu_item"("menu_category_id");

-- CreateIndex
CREATE UNIQUE INDEX "menu_item_establishment_id_code_key" ON "menu_item"("establishment_id", "code");

-- CreateIndex
CREATE INDEX "routing_rule_establishment_id_idx" ON "routing_rule"("establishment_id");

-- CreateIndex
CREATE INDEX "routing_rule_destination_station_id_idx" ON "routing_rule"("destination_station_id");

-- CreateIndex
CREATE INDEX "input_event_establishment_id_idx" ON "input_event"("establishment_id");

-- CreateIndex
CREATE INDEX "input_event_bar_order_id_idx" ON "input_event"("bar_order_id");

-- CreateIndex
CREATE UNIQUE INDEX "input_event_establishment_id_source_type_idempotency_key_key" ON "input_event"("establishment_id", "source_type", "idempotency_key");

-- CreateIndex
CREATE INDEX "bar_order_establishment_id_business_date_idx" ON "bar_order"("establishment_id", "business_date");

-- CreateIndex
CREATE INDEX "bar_order_bar_table_id_idx" ON "bar_order"("bar_table_id");

-- CreateIndex
CREATE UNIQUE INDEX "bar_order_establishment_id_source_type_external_order_id_key" ON "bar_order"("establishment_id", "source_type", "external_order_id");

-- CreateIndex
CREATE INDEX "order_line_bar_order_id_idx" ON "order_line"("bar_order_id");

-- CreateIndex
CREATE UNIQUE INDEX "order_line_bar_order_id_external_line_id_key" ON "order_line"("bar_order_id", "external_line_id");

-- CreateIndex
CREATE UNIQUE INDEX "station_ticket_current_responsibility_id_key" ON "station_ticket"("current_responsibility_id");

-- CreateIndex
CREATE INDEX "station_ticket_station_id_current_state_station_available_a_idx" ON "station_ticket"("station_id", "current_state", "station_available_at", "id");

-- CreateIndex
CREATE INDEX "station_ticket_bar_order_id_idx" ON "station_ticket"("bar_order_id");

-- CreateIndex
CREATE INDEX "station_ticket_line_station_ticket_id_idx" ON "station_ticket_line"("station_ticket_id");

-- CreateIndex
CREATE INDEX "station_ticket_line_order_line_id_idx" ON "station_ticket_line"("order_line_id");

-- CreateIndex
CREATE UNIQUE INDEX "ticket_responsibility_start_workflow_event_id_key" ON "ticket_responsibility"("start_workflow_event_id");

-- CreateIndex
CREATE UNIQUE INDEX "ticket_responsibility_end_workflow_event_id_key" ON "ticket_responsibility"("end_workflow_event_id");

-- CreateIndex
CREATE INDEX "ticket_responsibility_station_ticket_id_idx" ON "ticket_responsibility"("station_ticket_id");

-- CreateIndex
CREATE INDEX "ticket_responsibility_employee_id_idx" ON "ticket_responsibility"("employee_id");

-- CreateIndex
CREATE UNIQUE INDEX "workflow_event_idempotency_key_key" ON "workflow_event"("idempotency_key");

-- CreateIndex
CREATE INDEX "workflow_event_station_ticket_id_occurred_at_idx" ON "workflow_event"("station_ticket_id", "occurred_at");

-- CreateIndex
CREATE INDEX "workflow_event_tablet_id_occurred_at_idx" ON "workflow_event"("tablet_id", "occurred_at");

-- CreateIndex
CREATE INDEX "audit_event_establishment_id_occurred_at_idx" ON "audit_event"("establishment_id", "occurred_at");

-- CreateIndex
CREATE INDEX "audit_event_affected_entity_type_affected_entity_id_idx" ON "audit_event"("affected_entity_type", "affected_entity_id");

-- CreateIndex
CREATE UNIQUE INDEX "review_submission_key_hash_key" ON "review"("submission_key_hash");

-- CreateIndex
CREATE INDEX "review_establishment_id_submitted_at_idx" ON "review"("establishment_id", "submitted_at");

-- CreateIndex
CREATE INDEX "review_matched_order_id_idx" ON "review"("matched_order_id");

-- CreateIndex
CREATE UNIQUE INDEX "idempotency_key_establishment_id_route_key_key" ON "idempotency_key"("establishment_id", "route", "key");

-- AddForeignKey
ALTER TABLE "employee" ADD CONSTRAINT "employee_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_role" ADD CONSTRAINT "employee_role_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_role" ADD CONSTRAINT "employee_role_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "role"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "employee_role" ADD CONSTRAINT "employee_role_granted_by_employee_id_fkey" FOREIGN KEY ("granted_by_employee_id") REFERENCES "employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tablet" ADD CONSTRAINT "tablet_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_session" ADD CONSTRAINT "work_session_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_session" ADD CONSTRAINT "work_session_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_session" ADD CONSTRAINT "work_session_started_from_tablet_id_fkey" FOREIGN KEY ("started_from_tablet_id") REFERENCES "tablet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_session" ADD CONSTRAINT "work_session_ended_from_tablet_id_fkey" FOREIGN KEY ("ended_from_tablet_id") REFERENCES "tablet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "station" ADD CONSTRAINT "station_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tablet_station_assignment" ADD CONSTRAINT "tablet_station_assignment_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tablet_station_assignment" ADD CONSTRAINT "tablet_station_assignment_tablet_id_fkey" FOREIGN KEY ("tablet_id") REFERENCES "tablet"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tablet_station_assignment" ADD CONSTRAINT "tablet_station_assignment_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "station"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tablet_station_assignment" ADD CONSTRAINT "tablet_station_assignment_default_employee_id_fkey" FOREIGN KEY ("default_employee_id") REFERENCES "employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tablet_station_assignment" ADD CONSTRAINT "tablet_station_assignment_work_session_id_fkey" FOREIGN KEY ("work_session_id") REFERENCES "work_session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bar_table" ADD CONSTRAINT "bar_table_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_category" ADD CONSTRAINT "menu_category_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_item" ADD CONSTRAINT "menu_item_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_item" ADD CONSTRAINT "menu_item_menu_category_id_fkey" FOREIGN KEY ("menu_category_id") REFERENCES "menu_category"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routing_rule" ADD CONSTRAINT "routing_rule_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routing_rule" ADD CONSTRAINT "routing_rule_menu_item_id_fkey" FOREIGN KEY ("menu_item_id") REFERENCES "menu_item"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routing_rule" ADD CONSTRAINT "routing_rule_menu_category_id_fkey" FOREIGN KEY ("menu_category_id") REFERENCES "menu_category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routing_rule" ADD CONSTRAINT "routing_rule_destination_station_id_fkey" FOREIGN KEY ("destination_station_id") REFERENCES "station"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routing_rule" ADD CONSTRAINT "routing_rule_created_by_employee_id_fkey" FOREIGN KEY ("created_by_employee_id") REFERENCES "employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "input_event" ADD CONSTRAINT "input_event_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "input_event" ADD CONSTRAINT "input_event_bar_order_id_fkey" FOREIGN KEY ("bar_order_id") REFERENCES "bar_order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bar_order" ADD CONSTRAINT "bar_order_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bar_order" ADD CONSTRAINT "bar_order_bar_table_id_fkey" FOREIGN KEY ("bar_table_id") REFERENCES "bar_table"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_line" ADD CONSTRAINT "order_line_bar_order_id_fkey" FOREIGN KEY ("bar_order_id") REFERENCES "bar_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "order_line" ADD CONSTRAINT "order_line_mapped_menu_item_id_fkey" FOREIGN KEY ("mapped_menu_item_id") REFERENCES "menu_item"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "station_ticket" ADD CONSTRAINT "station_ticket_bar_order_id_fkey" FOREIGN KEY ("bar_order_id") REFERENCES "bar_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "station_ticket" ADD CONSTRAINT "station_ticket_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "station"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "station_ticket_line" ADD CONSTRAINT "station_ticket_line_station_ticket_id_fkey" FOREIGN KEY ("station_ticket_id") REFERENCES "station_ticket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "station_ticket_line" ADD CONSTRAINT "station_ticket_line_order_line_id_fkey" FOREIGN KEY ("order_line_id") REFERENCES "order_line"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "station_ticket_line" ADD CONSTRAINT "station_ticket_line_routing_rule_id_fkey" FOREIGN KEY ("routing_rule_id") REFERENCES "routing_rule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_responsibility" ADD CONSTRAINT "ticket_responsibility_station_ticket_id_fkey" FOREIGN KEY ("station_ticket_id") REFERENCES "station_ticket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_responsibility" ADD CONSTRAINT "ticket_responsibility_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_responsibility" ADD CONSTRAINT "ticket_responsibility_assigned_by_employee_id_fkey" FOREIGN KEY ("assigned_by_employee_id") REFERENCES "employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_responsibility" ADD CONSTRAINT "ticket_responsibility_work_session_id_fkey" FOREIGN KEY ("work_session_id") REFERENCES "work_session"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_responsibility" ADD CONSTRAINT "ticket_responsibility_tablet_id_fkey" FOREIGN KEY ("tablet_id") REFERENCES "tablet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_responsibility" ADD CONSTRAINT "ticket_responsibility_start_workflow_event_id_fkey" FOREIGN KEY ("start_workflow_event_id") REFERENCES "workflow_event"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ticket_responsibility" ADD CONSTRAINT "ticket_responsibility_end_workflow_event_id_fkey" FOREIGN KEY ("end_workflow_event_id") REFERENCES "workflow_event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_event" ADD CONSTRAINT "workflow_event_station_ticket_id_fkey" FOREIGN KEY ("station_ticket_id") REFERENCES "station_ticket"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_event" ADD CONSTRAINT "workflow_event_input_event_id_fkey" FOREIGN KEY ("input_event_id") REFERENCES "input_event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_event" ADD CONSTRAINT "workflow_event_employee_id_fkey" FOREIGN KEY ("employee_id") REFERENCES "employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_event" ADD CONSTRAINT "workflow_event_work_session_id_fkey" FOREIGN KEY ("work_session_id") REFERENCES "work_session"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_event" ADD CONSTRAINT "workflow_event_tablet_id_fkey" FOREIGN KEY ("tablet_id") REFERENCES "tablet"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_event" ADD CONSTRAINT "workflow_event_station_id_fkey" FOREIGN KEY ("station_id") REFERENCES "station"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_event" ADD CONSTRAINT "workflow_event_causation_event_id_fkey" FOREIGN KEY ("causation_event_id") REFERENCES "workflow_event"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_event" ADD CONSTRAINT "audit_event_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "audit_event" ADD CONSTRAINT "audit_event_actor_employee_id_fkey" FOREIGN KEY ("actor_employee_id") REFERENCES "employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review" ADD CONSTRAINT "review_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review" ADD CONSTRAINT "review_bar_table_id_fkey" FOREIGN KEY ("bar_table_id") REFERENCES "bar_table"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review" ADD CONSTRAINT "review_matched_order_id_fkey" FOREIGN KEY ("matched_order_id") REFERENCES "bar_order"("id") ON DELETE SET NULL ON UPDATE CASCADE;
