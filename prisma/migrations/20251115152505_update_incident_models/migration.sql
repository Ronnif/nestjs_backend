-- AlterEnum
ALTER TYPE "IncidentStatus" ADD VALUE 'pendiente_verificacion';

-- AlterTable
ALTER TABLE "incident_reports" ADD COLUMN     "resolutionLocation" TEXT;

-- CreateTable
CREATE TABLE "IncidentResolutionVote" (
    "id" SERIAL NOT NULL,
    "incidentId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "vote" BOOLEAN NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "IncidentResolutionVote_pkey" PRIMARY KEY ("id")
);

-- AddForeignKey
ALTER TABLE "IncidentResolutionVote" ADD CONSTRAINT "IncidentResolutionVote_incidentId_fkey" FOREIGN KEY ("incidentId") REFERENCES "incident_reports"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "IncidentResolutionVote" ADD CONSTRAINT "IncidentResolutionVote_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
