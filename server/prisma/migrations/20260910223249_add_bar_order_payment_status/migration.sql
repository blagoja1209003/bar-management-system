-- AlterTable
ALTER TABLE "bar_order" ADD COLUMN     "paid_at" TIMESTAMPTZ,
ADD COLUMN     "payment_status" VARCHAR(30) NOT NULL DEFAULT 'UNPAID';
