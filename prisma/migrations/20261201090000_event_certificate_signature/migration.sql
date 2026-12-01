-- AlterTable
ALTER TABLE "events" ADD COLUMN "certificateSignatureFileId" TEXT;

-- CreateIndex
CREATE UNIQUE INDEX "events_certificateSignatureFileId_key" ON "events"("certificateSignatureFileId");

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_certificateSignatureFileId_fkey" FOREIGN KEY ("certificateSignatureFileId") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
