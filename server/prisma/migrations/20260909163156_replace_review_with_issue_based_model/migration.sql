/*
  Warnings:

  - You are about to drop the column `bar_table_id` on the `review` table. All the data in the column will be lost.
  - You are about to drop the column `comment_text` on the `review` table. All the data in the column will be lost.
  - You are about to drop the column `match_confidence` on the `review` table. All the data in the column will be lost.
  - You are about to drop the column `match_method` on the `review` table. All the data in the column will be lost.
  - You are about to drop the column `match_status` on the `review` table. All the data in the column will be lost.
  - You are about to drop the column `matched_order_id` on the `review` table. All the data in the column will be lost.
  - You are about to drop the column `overall_rating` on the `review` table. All the data in the column will be lost.
  - You are about to drop the column `privacy_notice_version` on the `review` table. All the data in the column will be lost.
  - You are about to drop the column `status` on the `review` table. All the data in the column will be lost.
  - You are about to drop the column `submission_key_hash` on the `review` table. All the data in the column will be lost.
  - You are about to drop the column `updated_at` on the `review` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[idempotency_key]` on the table `review` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `bar_order_id` to the `review` table without a default value. This is not possible if the table is not empty.
  - Added the required column `correlation_id` to the `review` table without a default value. This is not possible if the table is not empty.
  - Added the required column `everything_good` to the `review` table without a default value. This is not possible if the table is not empty.
  - Added the required column `idempotency_key` to the `review` table without a default value. This is not possible if the table is not empty.

*/
-- DropForeignKey
ALTER TABLE "review" DROP CONSTRAINT "review_bar_table_id_fkey";

-- DropForeignKey
ALTER TABLE "review" DROP CONSTRAINT "review_matched_order_id_fkey";

-- DropIndex
DROP INDEX "review_matched_order_id_idx";

-- DropIndex
DROP INDEX "review_submission_key_hash_key";

-- AlterTable
ALTER TABLE "review" DROP COLUMN "bar_table_id",
DROP COLUMN "comment_text",
DROP COLUMN "match_confidence",
DROP COLUMN "match_method",
DROP COLUMN "match_status",
DROP COLUMN "matched_order_id",
DROP COLUMN "overall_rating",
DROP COLUMN "privacy_notice_version",
DROP COLUMN "status",
DROP COLUMN "submission_key_hash",
DROP COLUMN "updated_at",
ADD COLUMN     "bar_order_id" UUID NOT NULL,
ADD COLUMN     "correlation_id" UUID NOT NULL,
ADD COLUMN     "everything_good" BOOLEAN NOT NULL,
ADD COLUMN     "idempotency_key" VARCHAR(255) NOT NULL,
ALTER COLUMN "submitted_at" DROP DEFAULT;

-- CreateTable
CREATE TABLE "review_issue" (
    "id" UUID NOT NULL,
    "review_id" UUID NOT NULL,
    "order_line_id" UUID,
    "external_item_id" VARCHAR(200) NOT NULL,
    "issue_types" TEXT[],
    "comment" TEXT,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "review_issue_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "review_issue_review_id_idx" ON "review_issue"("review_id");

-- CreateIndex
CREATE UNIQUE INDEX "review_idempotency_key_key" ON "review"("idempotency_key");

-- CreateIndex
CREATE INDEX "review_bar_order_id_idx" ON "review"("bar_order_id");

-- AddForeignKey
ALTER TABLE "review" ADD CONSTRAINT "review_bar_order_id_fkey" FOREIGN KEY ("bar_order_id") REFERENCES "bar_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_issue" ADD CONSTRAINT "review_issue_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "review"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_issue" ADD CONSTRAINT "review_issue_order_line_id_fkey" FOREIGN KEY ("order_line_id") REFERENCES "order_line"("id") ON DELETE SET NULL ON UPDATE CASCADE;
