-- AlterTable
ALTER TABLE "menu_items" ADD COLUMN     "category" TEXT,
ADD COLUMN     "image_url" TEXT,
ADD COLUMN     "sort_order" INTEGER NOT NULL DEFAULT 0;
