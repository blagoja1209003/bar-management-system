-- CreateTable
CREATE TABLE "sort_field" (
    "id" UUID NOT NULL,
    "establishment_id" UUID NOT NULL,
    "label" VARCHAR(50) NOT NULL,
    "display_order" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "current_assignment_id" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "sort_field_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sort_field_assignment" (
    "id" UUID NOT NULL,
    "sort_field_id" UUID NOT NULL,
    "bar_order_id" UUID NOT NULL,
    "assigned_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ready_at" TIMESTAMPTZ,
    "cleared_at" TIMESTAMPTZ,
    "cleared_by_employee_id" UUID,
    "correlation_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "sort_field_assignment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "sort_field_current_assignment_id_key" ON "sort_field"("current_assignment_id");

-- CreateIndex
CREATE INDEX "sort_field_establishment_id_idx" ON "sort_field"("establishment_id");

-- CreateIndex
CREATE UNIQUE INDEX "sort_field_establishment_id_label_key" ON "sort_field"("establishment_id", "label");

-- CreateIndex
CREATE INDEX "sort_field_assignment_sort_field_id_idx" ON "sort_field_assignment"("sort_field_id");

-- CreateIndex
CREATE INDEX "sort_field_assignment_bar_order_id_idx" ON "sort_field_assignment"("bar_order_id");

-- AddForeignKey
ALTER TABLE "sort_field" ADD CONSTRAINT "sort_field_establishment_id_fkey" FOREIGN KEY ("establishment_id") REFERENCES "establishment"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sort_field_assignment" ADD CONSTRAINT "sort_field_assignment_sort_field_id_fkey" FOREIGN KEY ("sort_field_id") REFERENCES "sort_field"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sort_field_assignment" ADD CONSTRAINT "sort_field_assignment_bar_order_id_fkey" FOREIGN KEY ("bar_order_id") REFERENCES "bar_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sort_field_assignment" ADD CONSTRAINT "sort_field_assignment_cleared_by_employee_id_fkey" FOREIGN KEY ("cleared_by_employee_id") REFERENCES "employee"("id") ON DELETE SET NULL ON UPDATE CASCADE;
