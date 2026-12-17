ALTER TABLE "establishment"
ADD COLUMN "closes_at" TIME(6),
ADD COLUMN "opens_at" TIME(6);

UPDATE "establishment"
SET
  "opens_at" = TIME '16:00:00',
  "closes_at" = TIME '02:00:00'
WHERE
  "opens_at" IS NULL
  OR "closes_at" IS NULL;

ALTER TABLE "establishment"
ALTER COLUMN "opens_at" SET NOT NULL,
ALTER COLUMN "closes_at" SET NOT NULL;

ALTER TABLE "menu_item"
ADD COLUMN "unit_cost" DECIMAL(10,2),
ADD COLUMN "unit_sale_price" DECIMAL(10,2);