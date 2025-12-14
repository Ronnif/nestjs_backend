/*
  Warnings:

  - The `entityType` column on the `User` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - You are about to drop the column `neighborhoodId` on the `incident_reports` table. All the data in the column will be lost.
  - You are about to drop the `neighborhoods` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "EntityType" AS ENUM ('municipalidad', 'empresa', 'ONG');

-- DropForeignKey
ALTER TABLE "public"."incident_reports" DROP CONSTRAINT "incident_reports_neighborhoodId_fkey";

-- AlterTable
ALTER TABLE "User" DROP COLUMN "entityType",
ADD COLUMN     "entityType" "EntityType";

-- AlterTable
ALTER TABLE "incident_reports" DROP COLUMN "neighborhoodId",
ADD COLUMN     "subdivisionId" INTEGER;

-- DropTable
DROP TABLE "public"."neighborhoods";

-- CreateTable
CREATE TABLE "District" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,

    CONSTRAINT "District_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Subdivision" (
    "id" SERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "description" TEXT,
    "districtId" INTEGER NOT NULL,

    CONSTRAINT "Subdivision_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "District_name_key" ON "District"("name");

-- AddForeignKey
ALTER TABLE "incident_reports" ADD CONSTRAINT "incident_reports_subdivisionId_fkey" FOREIGN KEY ("subdivisionId") REFERENCES "Subdivision"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Subdivision" ADD CONSTRAINT "Subdivision_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
