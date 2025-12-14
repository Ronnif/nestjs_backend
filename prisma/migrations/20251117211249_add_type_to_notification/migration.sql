/*
  Warnings:

  - Added the required column `category` to the `Tip` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "Tip" ADD COLUMN     "category" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "notifications" ADD COLUMN     "type" TEXT NOT NULL DEFAULT 'system';
