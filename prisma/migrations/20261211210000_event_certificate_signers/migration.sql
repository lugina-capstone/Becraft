-- CreateTable
CREATE TABLE "event_certificate_signers" (
    "id" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "position" INTEGER NOT NULL,
    "name" TEXT NOT NULL,
    "title" TEXT,
    "signatureFileId" TEXT,

    CONSTRAINT "event_certificate_signers_pkey" PRIMARY KEY ("id")
);

-- Pindahkan penanggung jawab dan tanda tangan lama menjadi penanda tangan pertama.
INSERT INTO "event_certificate_signers" ("id", "eventId", "position", "name", "signatureFileId")
SELECT 'ecs_' || e."id", e."id", 0, COALESCE(e."certificateSigner", u."name"), e."certificateSignatureFileId"
FROM "events" e
JOIN "users" u ON u."id" = e."creatorId"
WHERE e."certificateSigner" IS NOT NULL OR e."certificateSignatureFileId" IS NOT NULL;

-- DropForeignKey
ALTER TABLE "events" DROP CONSTRAINT "events_certificateSignatureFileId_fkey";

-- DropIndex
DROP INDEX "events_certificateSignatureFileId_key";

-- AlterTable
ALTER TABLE "events" DROP COLUMN "certificateSignatureFileId",
DROP COLUMN "certificateSigner";

-- CreateIndex
CREATE UNIQUE INDEX "event_certificate_signers_signatureFileId_key" ON "event_certificate_signers"("signatureFileId");

-- CreateIndex
CREATE UNIQUE INDEX "event_certificate_signers_eventId_position_key" ON "event_certificate_signers"("eventId", "position");

-- AddForeignKey
ALTER TABLE "event_certificate_signers" ADD CONSTRAINT "event_certificate_signers_eventId_fkey" FOREIGN KEY ("eventId") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_certificate_signers" ADD CONSTRAINT "event_certificate_signers_signatureFileId_fkey" FOREIGN KEY ("signatureFileId") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
