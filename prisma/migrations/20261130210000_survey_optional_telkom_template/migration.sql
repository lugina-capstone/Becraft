-- AlterTable
ALTER TABLE "milestones" ADD COLUMN "surveyEnabled" BOOLEAN NOT NULL DEFAULT true;

-- Templat sertifikat bawaan "Telkom University" (berlaku untuk semua organisasi)
INSERT INTO "certificate_templates" ("id", "name", "layout", "createdAt", "updatedAt")
SELECT 'tpl_telkom_university', 'Telkom University', 'telkom', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
WHERE NOT EXISTS (
  SELECT 1 FROM "certificate_templates" WHERE "layout" = 'telkom' AND "organizationId" IS NULL
);
