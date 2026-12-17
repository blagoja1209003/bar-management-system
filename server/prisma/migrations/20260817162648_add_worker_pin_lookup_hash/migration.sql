/*
  Warnings:

  - A unique constraint covering the columns `[worker_pin_lookup_hash]` on the table `employee` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "employee" ADD COLUMN     "worker_pin_lookup_hash" VARCHAR(64);

-- CreateIndex
CREATE UNIQUE INDEX "employee_worker_pin_lookup_hash_key" ON "employee"("worker_pin_lookup_hash");
