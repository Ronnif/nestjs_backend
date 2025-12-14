/*
  Warnings:

  - Added the required column `district` to the `neighborhoods` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "neighborhoods" ADD COLUMN     "district" TEXT NOT NULL;
