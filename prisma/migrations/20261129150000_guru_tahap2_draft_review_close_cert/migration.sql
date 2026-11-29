-- AlterTable
ALTER TABLE "events" ADD COLUMN     "closeReason" TEXT;

-- AlterTable
ALTER TABLE "certificate_templates" ADD COLUMN     "fileId" TEXT,
ADD COLUMN     "layoutConfig" JSONB;

-- CreateTable
CREATE TABLE "grade_drafts" (
    "id" TEXT NOT NULL,
    "submissionId" TEXT NOT NULL,
    "graderId" TEXT NOT NULL,
    "scores" JSONB NOT NULL DEFAULT '{}',
    "feedback" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "grade_drafts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "participant_milestone_reviews" (
    "id" TEXT NOT NULL,
    "milestoneId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "reviewedAt" TIMESTAMP(3),
    "reviewedById" TEXT,
    "internalNote" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "participant_milestone_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "certificate_templates_fileId_key" ON "certificate_templates"("fileId");

-- CreateIndex
CREATE UNIQUE INDEX "grade_drafts_submissionId_key" ON "grade_drafts"("submissionId");

-- CreateIndex
CREATE INDEX "grade_drafts_graderId_idx" ON "grade_drafts"("graderId");

-- CreateIndex
CREATE INDEX "participant_milestone_reviews_userId_idx" ON "participant_milestone_reviews"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "participant_milestone_reviews_milestoneId_userId_key" ON "participant_milestone_reviews"("milestoneId", "userId");

-- AddForeignKey
ALTER TABLE "grade_drafts" ADD CONSTRAINT "grade_drafts_submissionId_fkey" FOREIGN KEY ("submissionId") REFERENCES "submissions"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "grade_drafts" ADD CONSTRAINT "grade_drafts_graderId_fkey" FOREIGN KEY ("graderId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_milestone_reviews" ADD CONSTRAINT "participant_milestone_reviews_milestoneId_fkey" FOREIGN KEY ("milestoneId") REFERENCES "milestones"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_milestone_reviews" ADD CONSTRAINT "participant_milestone_reviews_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "participant_milestone_reviews" ADD CONSTRAINT "participant_milestone_reviews_reviewedById_fkey" FOREIGN KEY ("reviewedById") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "certificate_templates" ADD CONSTRAINT "certificate_templates_fileId_fkey" FOREIGN KEY ("fileId") REFERENCES "files"("id") ON DELETE SET NULL ON UPDATE CASCADE;
