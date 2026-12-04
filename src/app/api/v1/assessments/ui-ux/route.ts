import { withApiClient } from "@/lib/api/client";
import { apiError } from "@/lib/api/response";
import { readUiUxAssessments } from "@/lib/api/ui-ux-assessments";
import { getUiUxGrant, uiUxCursor } from "@/lib/api/ui-ux-grants";
import {
  uiUxQuerySchema,
  uiUxResponseSchema,
  type UiUxResponse,
} from "@/lib/api/ui-ux-schema";
import { env } from "@/lib/env";

const notFound = () => apiError(404, "not_found", "Acara tidak ditemukan");
const invalidCursor = () =>
  apiError(400, "invalid_cursor", "Cursor tidak valid untuk permintaan ini");

export const GET = withApiClient(
  "assessments:ui-ux:read",
  async (request, client) => {
    const params = [...new URL(request.url).searchParams];
    const input = uiUxQuerySchema.safeParse(Object.fromEntries(params));
    if (
      !input.success ||
      new Set(params.map(([key]) => key)).size !== params.length
    )
      return apiError(400, "invalid_query", "Parameter kueri tidak valid");

    const query = input.data;
    const grant = getUiUxGrant(client.id, query.eventId);
    if (!grant) return notFound();
    const cursor = uiUxCursor(
      env.BETTER_AUTH_SECRET,
      grant,
      query.assignmentId,
    );
    const after = query.cursor ? cursor.decode(query.cursor) : null;
    if (query.cursor && !after) return invalidCursor();

    const result = await readUiUxAssessments(grant, query, after);
    if (!result) return notFound();
    const { event, rows } = result;
    const refs = new Map(grant.roster.map((r) => [r.userId, r.participantRef]));
    const page = rows.slice(0, query.limit);
    const last = page.at(-1);
    const refFor = (userId: string) => {
      const ref = refs.get(userId);
      if (!ref) throw new Error("Participant reference missing");
      return ref;
    };
    const body: UiUxResponse = {
      status: "draft",
      data: page.map((row) => ({
        participantRef: refFor(row.userId),
        eventId: event.id,
        eventName: event.title,
        assignmentId: row.milestoneId,
        assignmentName: row.assignmentName,
        score: row.score,
        kkm: event.kkm ?? null,
        assignedAt: null,
      })),
      pagination: {
        nextCursor:
          last && rows.length > query.limit
            ? cursor.encode(last.milestoneId, refFor(last.userId))
            : null,
      },
    };
    return Response.json(uiUxResponseSchema.parse(body));
  },
);
