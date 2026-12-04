import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

import { z } from "zod";

import { participantRef, recordId } from "@/lib/api/ui-ux-schema";

const grantSchema = z
  .strictObject({
    clientId: recordId,
    organizationId: recordId,
    eventId: recordId,
    expiresAt: z.iso.datetime(),
    includeEventKkm: z.boolean().default(false),
    roster: z
      .array(z.strictObject({ userId: recordId, participantRef }))
      .min(1)
      .max(1000),
  })
  .refine(
    ({ roster }) =>
      new Set(roster.map((r) => r.userId)).size === roster.length &&
      new Set(roster.map((r) => r.participantRef)).size === roster.length,
  );

const grantsSchema = z
  .array(grantSchema)
  .max(100)
  .refine(
    (grants) =>
      new Set(grants.map((g) => `${g.clientId}/${g.eventId}`)).size ===
      grants.length,
  );

export type UiUxGrant = z.output<typeof grantSchema>;

export function getUiUxGrant(clientId: string, eventId: string) {
  const raw = process.env.UI_UX_DRAFT_GRANTS;
  if (!raw || process.env.NODE_ENV === "production") return undefined;
  try {
    const result = grantsSchema.safeParse(JSON.parse(raw));
    if (!result.success) return undefined;
    return result.data.find(
      (grant) =>
        grant.clientId === clientId &&
        grant.eventId === eventId &&
        Date.parse(grant.expiresAt) > Date.now(),
    );
  } catch {
    return undefined;
  }
}

const cursorSchema = z.tuple([recordId, participantRef]);

export function uiUxCursor(
  secret: string,
  grant: UiUxGrant,
  assignmentId: string | undefined,
  view: "summary" | "rubric",
) {
  const context = JSON.stringify([
    view === "rubric"
      ? "becraft/ui-ux/rubric/cursor/v1"
      : "becraft/ui-ux/cursor/v1",
    grant,
    assignmentId,
  ]);
  const sign = (encoded: string) =>
    createHmac("sha256", secret)
      .update(context)
      .update(".")
      .update(encoded)
      .digest();
  return {
    encode(milestoneId: string, ref: string) {
      const encoded = Buffer.from(JSON.stringify([milestoneId, ref])).toString(
        "base64url",
      );
      return `${encoded}.${sign(encoded).toString("base64url")}`;
    },
    decode(token: string) {
      const [encoded, signature] = token.split(".");
      const expected = sign(encoded);
      const provided = Buffer.from(signature, "base64url");
      if (
        expected.length !== provided.length ||
        provided.toString("base64url") !== signature ||
        !timingSafeEqual(expected, provided)
      )
        return null;
      const parsed = cursorSchema.safeParse(
        JSON.parse(Buffer.from(encoded, "base64url").toString("utf8")),
      );
      if (!parsed.success) return null;
      const [milestoneId, ref] = parsed.data;
      const participant = grant.roster.find(
        (row) => row.participantRef === ref,
      );
      return participant ? { milestoneId, userId: participant.userId } : null;
    },
  };
}
