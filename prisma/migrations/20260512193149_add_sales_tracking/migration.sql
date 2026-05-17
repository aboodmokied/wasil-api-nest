-- AlterTable
ALTER TABLE "menu_items" ADD COLUMN     "total_sales" INTEGER NOT NULL DEFAULT 0;

-- CreateTable
CREATE TABLE "menu_item_weekly_sales" (
    "id" TEXT NOT NULL,
    "menu_item_id" TEXT NOT NULL,
    "week" INTEGER NOT NULL,
    "year" INTEGER NOT NULL,
    "sales_count" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "menu_item_weekly_sales_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "menu_item_weekly_sales_menu_item_id_week_year_key" ON "menu_item_weekly_sales"("menu_item_id", "week", "year");

-- AddForeignKey
ALTER TABLE "menu_item_weekly_sales" ADD CONSTRAINT "menu_item_weekly_sales_menu_item_id_fkey" FOREIGN KEY ("menu_item_id") REFERENCES "menu_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
