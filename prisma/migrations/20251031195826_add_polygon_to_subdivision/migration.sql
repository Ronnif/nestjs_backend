/*
  Warnings:

  - You are about to drop the column `district` on the `User` table. All the data in the column will be lost.
  - You are about to drop the column `district` on the `incident_reports` table. All the data in the column will be lost.

*/
-- DropIndex
DROP INDEX "public"."idx_users_district_total_points";

-- AlterTable
ALTER TABLE "Subdivision" ADD COLUMN     "polygon" JSONB;

-- AlterTable
ALTER TABLE "User" DROP COLUMN "district",
ADD COLUMN     "districtId" INTEGER;

-- AlterTable
ALTER TABLE "incident_reports" DROP COLUMN "district";

-- CreateIndex
CREATE INDEX "idx_users_district_total_points" ON "User"("districtId", "totalPoints");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_districtId_fkey" FOREIGN KEY ("districtId") REFERENCES "District"("id") ON DELETE SET NULL ON UPDATE CASCADE;
