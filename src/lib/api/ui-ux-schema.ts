import { z } from "zod";

export const recordId = z.string().regex(/^[A-Za-z0-9_-]{1,80}$/);
export const participantRef = z
  .string()
  .regex(/^p_[A-Za-z0-9_-]{16,64}$/)
  .meta({
    description: "ID pseudonim dari roster; bukan ID akun Becraft.",
    example: "p_abcdefghijklmnop",
  });
const cursor = z.string().regex(/^[A-Za-z0-9_-]{1,300}\.[A-Za-z0-9_-]{43}$/);

const query = {
  eventId: recordId,
  assignmentId: recordId.optional(),
  cursor: cursor.optional(),
};
const pageSize = z.number().int().min(1).max(200);

export const uiUxQuerySchema = z.strictObject({
  ...query,
  limit: z
    .string()
    .regex(/^[1-9][0-9]{0,2}$/)
    .transform(Number)
    .pipe(pageSize)
    .default(100),
});

export const uiUxOpenApiQuery = z.object({
  ...query,
  limit: pageSize.default(100),
});

const assessment = z.strictObject({
  participantRef,
  eventId: recordId,
  eventName: z.string(),
  assignmentId: recordId,
  assignmentName: z.string(),
  score: z.number().min(0).max(100),
  kkm: z.number().int().min(0).max(100).nullable().meta({
    description:
      "KKM event jika termasuk dalam grant; null jika tidak diekspor.",
  }),
  assignedAt: z.null().meta({
    description:
      "Tanggal tugas diberikan, bukan tenggat. Selalu null di draft ini karena belum ada sumber yang sah.",
  }),
});

export const uiUxResponseSchema = z.object({
  status: z.literal("draft"),
  data: z.array(assessment),
  pagination: z.object({ nextCursor: cursor.nullable() }),
});

export const uiUxRubricCriterionSchema = z.strictObject({
  criterionId: recordId,
  criterionName: z.string(),
  order: z.number().int(),
  score: z.number().int().min(1).max(5),
  maxScore: z.literal(5),
});

export const uiUxRubricResponseSchema = uiUxResponseSchema.extend({
  data: z.array(
    assessment.extend({ criteria: z.array(uiUxRubricCriterionSchema) }),
  ),
});

export type UiUxQuery = z.output<typeof uiUxQuerySchema>;
export type UiUxRubricCriterion = z.output<typeof uiUxRubricCriterionSchema>;
