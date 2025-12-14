/*
  Warnings:

  - You are about to drop the column `photoUrl` on the `actions` table. All the data in the column will be lost.
  - You are about to drop the column `type` on the `actions` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "actions" DROP COLUMN "photoUrl",
DROP COLUMN "type",
ADD COLUMN     "files" TEXT[],
ADD COLUMN     "location" TEXT;
