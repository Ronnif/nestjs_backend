-- AlterTable
ALTER TABLE "actions" ALTER COLUMN "files" SET DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "incident_reports" ADD COLUMN     "resolutionVideos" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- DropEnum
DROP TYPE "EntityType";

-- CreateIndex
CREATE INDEX "idx_incident_status" ON "incident_reports"("status");

-- CreateIndex
CREATE INDEX "idx_incident_priority" ON "incident_reports"("priority");
