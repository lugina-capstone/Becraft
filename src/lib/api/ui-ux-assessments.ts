import "server-only";

import { Prisma } from "@/generated/prisma/client";
import type { UiUxGrant } from "@/lib/api/ui-ux-grants";
import type { UiUxQuery, UiUxRubricCriterion } from "@/lib/api/ui-ux-schema";
import { db } from "@/lib/db";

type Row = {
  userId: string;
  milestoneId: string;
  assignmentName: string;
  score: number;
  gradeId: string;
};

export function readUiUxAssessments(
  grant: UiUxGrant,
  query: UiUxQuery,
  after: { milestoneId: string; userId: string } | null,
  includeRubric: boolean,
) {
  return db.$transaction(
    async (tx) => {
      const event = await tx.event.findFirst({
        where: {
          id: grant.eventId,
          organizationId: grant.organizationId,
          organization: { status: "APPROVED" },
          fieldId: "field_uiux",
          status: "PUBLISHED",
        },
        select: {
          id: true,
          title: true,
          kkm: grant.includeEventKkm,
        },
      });
      if (!event) return null;

      // Versi baru yang belum dinilai tetap menutup nilai versi sebelumnya.
      const rows = await tx.$queryRaw<Row[]>`
        SELECT s."userId", s."milestoneId", m.title AS "assignmentName", g.score, g.id AS "gradeId"
        FROM "milestones" m
        JOIN "submissions" s ON s."milestoneId" = m.id
        JOIN "enrollments" e ON e."eventId" = m."eventId" AND e."userId" = s."userId"
        JOIN "users" u ON u.id = e."userId" AND u.status = 'ACTIVE'
        JOIN "grades" g ON g."submissionId" = s.id
        WHERE m."eventId" = ${event.id}
          AND s."userId" IN (${Prisma.join(grant.roster.map((r) => r.userId))})
          AND s.status = 'GRADED'
          AND NOT EXISTS (
            SELECT 1 FROM "submissions" newer
            WHERE newer."milestoneId" = s."milestoneId"
              AND newer."userId" = s."userId" AND newer.version > s.version
          )
          ${query.assignmentId ? Prisma.sql`AND s."milestoneId" = ${query.assignmentId}` : Prisma.empty}
          ${after ? Prisma.sql`AND (s."milestoneId", s."userId") > (${after.milestoneId}, ${after.userId})` : Prisma.empty}
        ORDER BY s."milestoneId", s."userId"
        LIMIT ${query.limit + 1}`;
      const criteriaByGrade = new Map<string, UiUxRubricCriterion[]>();
      const page = rows.slice(0, query.limit);
      if (includeRubric && page.length > 0) {
        const scores = await tx.gradeScore.findMany({
          where: { gradeId: { in: page.map((row) => row.gradeId) } },
          select: {
            gradeId: true,
            score: true,
            criterion: { select: { id: true, name: true, order: true } },
          },
          orderBy: [{ criterion: { order: "asc" } }, { criterionId: "asc" }],
        });
        for (const { gradeId, score, criterion } of scores) {
          const criteria = criteriaByGrade.get(gradeId) ?? [];
          criteria.push({
            criterionId: criterion.id,
            criterionName: criterion.name,
            order: criterion.order,
            score,
            maxScore: 5,
          });
          criteriaByGrade.set(gradeId, criteria);
        }
      }
      return { event, rows, criteriaByGrade };
    },
    { isolationLevel: "RepeatableRead" },
  );
}
