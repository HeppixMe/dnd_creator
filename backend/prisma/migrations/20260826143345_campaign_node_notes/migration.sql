-- AlterTable
ALTER TABLE "CampaignNode" ADD COLUMN     "linkedNoteId" TEXT;

-- AddForeignKey
ALTER TABLE "CampaignNode" ADD CONSTRAINT "CampaignNode_linkedNoteId_fkey" FOREIGN KEY ("linkedNoteId") REFERENCES "Note"("id") ON DELETE SET NULL ON UPDATE CASCADE;
