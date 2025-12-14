/*
  Warnings:

  - You are about to drop the column `entityType` on the `User` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[avatarUrl]` on the table `User` will be added. If there are existing duplicate values, this will fail.

*/
-- AlterTable
ALTER TABLE "User" DROP COLUMN "entityType";

-- CreateIndex
CREATE UNIQUE INDEX "User_avatarUrl_key" ON "User"("avatarUrl");
