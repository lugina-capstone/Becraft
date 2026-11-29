-- DropIndex
DROP INDEX "grade_drafts_submissionId_key";

-- CreateIndex
CREATE UNIQUE INDEX "grade_drafts_submissionId_graderId_key" ON "grade_drafts"("submissionId", "graderId");
