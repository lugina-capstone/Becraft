import { beforeEach, describe, expect, it, vi } from "vitest";

const db = vi.hoisted(() => ({
  apiClient: { findUnique: vi.fn() },
  $queryRaw: vi.fn(),
}));
const read = vi.hoisted(() => vi.fn());

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db }));
vi.mock("@/lib/env", () => ({
  env: { BETTER_AUTH_SECRET: "test signing secret" },
}));
vi.mock("@/lib/api/ui-ux-assessments", () => ({ readUiUxAssessments: read }));

import { GET } from "@/app/api/v1/assessments/ui-ux/route";
import { GET as GET_RUBRIC } from "@/app/api/v1/assessments/ui-ux/rubric/route";
import { openApiDocument } from "@/lib/api/openapi";

const roster = [
  { userId: "user_alpha", participantRef: "p_abcdefghijklmnop" },
  { userId: "user_beta", participantRef: "p_qrstuvwxyzABCDEF" },
];
const grant = {
  clientId: "client_a",
  organizationId: "org_a",
  eventId: "event_a",
  expiresAt: "2099-01-01T00:00:00Z",
  roster,
};
const event = { id: grant.eventId, title: "Desain" };
const row = (index: number) => ({
  userId: roster[index].userId,
  milestoneId: "task_a",
  assignmentName: "Wireframe",
  score: 80,
});

function grants(value: unknown[] = [grant]) {
  vi.stubEnv("UI_UX_DRAFT_GRANTS", JSON.stringify(value));
}

function get(
  query = "eventId=event_a",
  key: string | null = "bu_fixture",
  view: "summary" | "rubric" = "summary",
) {
  const suffix = view === "rubric" ? "/rubric" : "";
  const handler = view === "rubric" ? GET_RUBRIC : GET;
  return handler(
    new Request(`http://localhost/api/v1/assessments/ui-ux${suffix}?${query}`, {
      headers: key ? { authorization: `Bearer ${key}` } : {},
    }),
    undefined,
  );
}

beforeEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
  grants();
  db.apiClient.findUnique.mockResolvedValue({
    id: "client_a",
    scopes: ["assessments:ui-ux:read"],
    revokedAt: null,
    rateLimit: 60,
  });
  db.$queryRaw.mockResolvedValue([{ count: 2 }]);
  read.mockResolvedValue({ event, rows: [row(0), row(1)] });
});

describe("draft UI/UX access", () => {
  it("authenticates a bearer before reaching the grant or data", async () => {
    expect((await get(undefined, null)).status).toBe(401);
    expect((await get(undefined, "invalid")).status).toBe(401);
    expect(db.apiClient.findUnique).not.toHaveBeenCalled();
    db.apiClient.findUnique.mockResolvedValueOnce(null);
    expect((await get()).status).toBe(401);
    db.apiClient.findUnique.mockResolvedValueOnce({ revokedAt: new Date() });
    expect((await get()).status).toBe(401);
    expect(read).not.toHaveBeenCalled();
  });

  it("preserves scope and rate-limit checks", async () => {
    db.apiClient.findUnique.mockResolvedValueOnce({
      id: "client_a",
      scopes: ["health:read"],
      rateLimit: 60,
    });
    expect((await get()).status).toBe(403);
    db.$queryRaw.mockResolvedValueOnce([{ count: 61 }]);
    const res = await get();
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    expect(read).not.toHaveBeenCalled();
  });

  it("denies an ungranted event, another client, and an expired grant", async () => {
    expect((await get("eventId=event_other")).status).toBe(404);
    grants([{ ...grant, clientId: "client_other" }]);
    expect((await get()).status).toBe(404);
    grants([{ ...grant, expiresAt: "2000-01-01T00:00:00Z" }]);
    expect((await get()).status).toBe(404);
    expect(read).not.toHaveBeenCalled();
  });

  it("fails closed for missing, malformed, ambiguous, or production config", async () => {
    vi.stubEnv("UI_UX_DRAFT_GRANTS", "");
    expect((await get()).status).toBe(404);
    vi.stubEnv("UI_UX_DRAFT_GRANTS", "{");
    expect((await get()).status).toBe(404);
    grants([grant, { ...grant, organizationId: "org_other" }]);
    expect((await get()).status).toBe(404);
    grants([{ ...grant, roster: [roster[0], roster[0]] }]);
    expect((await get()).status).toBe(404);
    grants([{ ...grant, includeStudentNames: true }]);
    expect((await get()).status).toBe(404);
    grants();
    vi.stubEnv("NODE_ENV", "production");
    expect((await get()).status).toBe(404);
    expect(read).not.toHaveBeenCalled();
  });

  it("does not disclose why an event failed the database policy", async () => {
    read.mockResolvedValueOnce(null);
    const denied = await get();
    grants([]);
    const missing = await get();
    expect(denied.status).toBe(404);
    expect(await denied.json()).toEqual(await missing.json());
    expect(denied.headers.get("Cache-Control")).toBe("private, no-store");
  });

  it.each([
    "",
    "eventId=event_a&eventId=event_b",
    "eventId=event_a&organizationId=org_a",
    "eventId=event_a&limit=201",
    "eventId=event_a&limit=1e2",
  ])("rejects invalid or unexpected query %s", async (query) => {
    expect((await get(query)).status).toBe(400);
    expect(read).not.toHaveBeenCalled();
  });

  it("projects only draft fields and blinds the raw user ID", async () => {
    const res = await get("eventId=event_a&assignmentId=task_a");
    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("private, no-store");
    const body = await res.json();
    expect(body).toEqual({
      status: "draft",
      data: roster.map(({ participantRef }) => ({
        participantRef,
        eventId: "event_a",
        eventName: "Desain",
        assignmentId: "task_a",
        assignmentName: "Wireframe",
        score: 80,
        kkm: null,
        assignedAt: null,
      })),
      pagination: { nextCursor: null },
    });
    expect(read).toHaveBeenCalledWith(
      expect.objectContaining({
        organizationId: "org_a",
        includeEventKkm: false,
        roster,
      }),
      expect.objectContaining({ assignmentId: "task_a", limit: 100 }),
      null,
      false,
    );
  });

  it("resumes a page; rejects tampering, changed filters, clients, or grants", async () => {
    const { pagination } = await (await get("eventId=event_a&limit=1")).json();
    const token: string = pagination.nextCursor;
    expect(
      Buffer.from(token.split(".")[0], "base64url").toString(),
    ).not.toContain("user_alpha");
    expect((await get(`eventId=event_a&cursor=${token}`)).status).toBe(200);
    expect(read).toHaveBeenLastCalledWith(
      expect.anything(),
      expect.anything(),
      {
        userId: "user_alpha",
        milestoneId: "task_a",
      },
      false,
    );
    const tampered = `${token.startsWith("a") ? "b" : "a"}${token.slice(1)}`;
    expect((await get(`eventId=event_a&cursor=${tampered}`)).status).toBe(400);
    expect(
      (await get(`eventId=event_a&assignmentId=task_a&cursor=${token}`)).status,
    ).toBe(400);
    grants([grant, { ...grant, eventId: "event_b" }]);
    expect((await get(`eventId=event_b&cursor=${token}`)).status).toBe(400);
    grants([{ ...grant, includeEventKkm: true }]);
    expect((await get(`eventId=event_a&cursor=${token}`)).status).toBe(400);
    grants([{ ...grant, clientId: "client_b" }]);
    db.apiClient.findUnique.mockResolvedValueOnce({
      id: "client_b",
      scopes: ["assessments:ui-ux:read"],
      rateLimit: 60,
    });
    expect((await get(`eventId=event_a&cursor=${token}`)).status).toBe(400);
    grants([]);
    expect((await get(`eventId=event_a&cursor=${token}`)).status).toBe(404);
  });

  it("requires the same grant and rejects cursors from the other endpoint", async () => {
    expect((await get(undefined, null, "rubric")).status).toBe(401);
    expect((await get("eventId=event_other", undefined, "rubric")).status).toBe(
      404,
    );
    expect(read).not.toHaveBeenCalled();

    const { pagination } = await (await get("eventId=event_a&limit=1")).json();
    expect(
      (
        await get(
          `eventId=event_a&cursor=${pagination.nextCursor}`,
          undefined,
          "rubric",
        )
      ).status,
    ).toBe(400);
    expect(read).toHaveBeenCalledTimes(1);
  });

  it("registers the draft in OpenAPI without a Technostress provider", () => {
    expect(openApiDocument.paths).toHaveProperty(["/assessments/ui-ux", "get"]);
    expect(openApiDocument.paths).toHaveProperty([
      "/assessments/ui-ux/rubric",
      "get",
    ]);
    expect(openApiDocument.paths).not.toHaveProperty(["/surveys/technostress"]);
  });
});
