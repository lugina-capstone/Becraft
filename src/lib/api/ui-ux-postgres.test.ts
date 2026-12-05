import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PrismaPg } from "@prisma/adapter-pg";

import { PrismaClient } from "@/generated/prisma/client";
import { generateApiKey } from "@/lib/api/api-key";

const isolated = vi.hoisted(() => ({ db: undefined as unknown }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({
  get db() {
    return isolated.db;
  },
}));
vi.mock("@/lib/env", () => ({
  env: { BETTER_AUTH_SECRET: "phase4-test-cursor-secret" },
}));

import { GET } from "@/app/api/v1/assessments/ui-ux/route";
import { GET as GET_RUBRIC } from "@/app/api/v1/assessments/ui-ux/rubric/route";

const database = process.env.PHASE4_TEST_DATABASE_URL;

describe.skipIf(!database)("UI/UX provider with isolated PostgreSQL", () => {
  let db: PrismaClient;
  const { key, hash, prefix } = generateApiKey();
  const tenant = "phase4_org_a";
  const otherTenant = "phase4_org_b";
  const pilot = "phase4_pilot";
  const otherEvent = "phase4_other";
  const sameTenantEvent = "phase4_same_tenant";
  const task = "phase4_task_a";
  const otherTask = "phase4_task_b";
  const secondTask = "phase4_task_c";
  const teacher = "phase4_teacher";
  const rubricId = "phase4_rubric";
  const clientId = "phase4_client_a";
  const roster = [
    "phase4_alpha",
    "phase4_pending",
    "phase4_removed",
    "phase4_no_enrollment",
    "phase4_beta",
  ].map((userId, i) => ({
    userId,
    participantRef: `p_phase4_fixture_000${i}`,
  }));
  const grant = {
    clientId,
    organizationId: tenant,
    eventId: pilot,
    expiresAt: "2099-01-01T00:00:00Z",
    roster,
  };

  function configure(grants: unknown[] = [grant]) {
    vi.stubEnv("UI_UX_DRAFT_GRANTS", JSON.stringify(grants));
  }

  function get(query: string, rubric = false) {
    const suffix = rubric ? "/rubric" : "";
    const handler = rubric ? GET_RUBRIC : GET;
    return handler(
      new Request(
        `http://localhost/api/v1/assessments/ui-ux${suffix}?${query}`,
        { headers: { Authorization: `Bearer ${key}` } },
      ),
      undefined,
    );
  }

  beforeAll(async () => {
    const url = new URL(database!);
    if (
      !["localhost", "127.0.0.1"].includes(url.hostname) ||
      url.pathname !== "/becraft_phase4_test"
    )
      throw new Error("Use the isolated local becraft_phase4_test database");
    db = new PrismaClient({
      adapter: new PrismaPg({ connectionString: database }),
    });
    isolated.db = db;
    for (const id of [tenant, otherTenant])
      await db.organization.upsert({
        where: { id },
        update: { status: "APPROVED" },
        create: {
          id,
          name: id,
          code: id,
          type: "SEKOLAH_UNIVERSITAS",
          status: "APPROVED",
        },
      });
    const outsider = "phase4_not_in_roster";
    for (const id of [teacher, outsider, ...roster.map((r) => r.userId)]) {
      const status = id === "phase4_removed" ? "DELETED" : "ACTIVE";
      await db.user.upsert({
        where: { id },
        update: { status },
        create: {
          id,
          email: `${id}@example.test`,
          name: "Siswa Contoh",
          status,
        },
      });
    }
    for (const [id, organizationId] of [
      [pilot, tenant],
      [otherEvent, otherTenant],
      [sameTenantEvent, tenant],
    ]) {
      await db.event.upsert({
        where: { id },
        update: { status: "PUBLISHED" },
        create: {
          id,
          organizationId,
          creatorId: teacher,
          title: id,
          status: "PUBLISHED",
          fieldId: "field_uiux",
          kkm: 75,
        },
      });
    }
    await db.rubric.upsert({
      where: { id: rubricId },
      update: {},
      create: {
        id: rubricId,
        title: "Rubrik contoh",
        organizationId: tenant,
        creatorId: teacher,
        fieldId: "field_uiux",
      },
    });
    for (const [id, order, name] of [
      ["phase4_layout", 1, "Tata letak"],
      ["phase4_navigation", 2, "Navigasi"],
    ] as const) {
      await db.rubricCriterion.upsert({
        where: { id },
        update: {},
        create: {
          id,
          rubricId,
          order,
          name,
          level1: "Private descriptor",
          level2: "Private descriptor",
          level3: "Private descriptor",
          level4: "Private descriptor",
          level5: "Private descriptor",
        },
      });
    }
    for (const [id, eventId, order] of [
      [task, pilot, 1],
      [otherTask, otherEvent, 1],
      [secondTask, pilot, 2],
    ] as const) {
      await db.milestone.upsert({
        where: { id },
        update: id === task ? { rubricId } : {},
        create: {
          id,
          eventId,
          order,
          title: id,
          rubricId: id === task ? rubricId : null,
          formats: ["TEXT"],
          dueAt: new Date("2026-12-01T00:00:00Z"),
        },
      });
    }
    for (const userId of [outsider, ...roster.map((r) => r.userId)]) {
      if (userId !== "phase4_no_enrollment")
        await db.enrollment.upsert({
          where: { eventId_userId: { eventId: pilot, userId } },
          update: {},
          create: { eventId: pilot, userId },
        });
      const submission = await db.submission.upsert({
        where: {
          milestoneId_userId_version: { milestoneId: task, userId, version: 1 },
        },
        update: {},
        create: {
          milestoneId: task,
          userId,
          status: "GRADED",
          text: "Not for export",
        },
      });
      const grade = await db.grade.upsert({
        where: { submissionId: submission.id },
        update: { totalScore: 8, maxScore: 10 },
        create: {
          submissionId: submission.id,
          graderId: teacher,
          totalScore: 8,
          maxScore: 10,
          score: 80,
          feedback: "Not for export",
        },
      });
      if (userId === roster[4].userId) continue;
      for (const [criterionId, score] of [
        ["phase4_navigation", 5],
        ["phase4_layout", 3],
      ] as const) {
        const key = { gradeId: grade.id, criterionId };
        await db.gradeScore.upsert({
          where: { gradeId_criterionId: key },
          update: { score },
          create: { ...key, score },
        });
      }
    }
    await db.submission.upsert({
      where: {
        milestoneId_userId_version: {
          milestoneId: task,
          userId: "phase4_pending",
          version: 2,
        },
      },
      update: {},
      create: { milestoneId: task, userId: "phase4_pending", version: 2 },
    });
    const userId = roster[0].userId;
    await db.enrollment.upsert({
      where: { eventId_userId: { eventId: otherEvent, userId } },
      update: {},
      create: { eventId: otherEvent, userId },
    });
    const foreignSubmission = await db.submission.upsert({
      where: {
        milestoneId_userId_version: {
          milestoneId: otherTask,
          userId,
          version: 1,
        },
      },
      update: {},
      create: { milestoneId: otherTask, userId, status: "GRADED" },
    });
    await db.grade.upsert({
      where: { submissionId: foreignSubmission.id },
      update: {},
      create: {
        submissionId: foreignSubmission.id,
        graderId: teacher,
        totalScore: 5,
        maxScore: 5,
        score: 100,
      },
    });
    await db.apiClient.upsert({
      where: { id: clientId },
      update: { keyHash: hash, keyPrefix: prefix },
      create: {
        id: clientId,
        name: clientId,
        keyHash: hash,
        keyPrefix: prefix,
        scopes: ["assessments:ui-ux:read"],
      },
    });
  }, 30_000);

  afterAll(async () => {
    vi.unstubAllEnvs();
    await db?.$disconnect();
  });

  it("returns only approved enrolled and active students with the latest graded version", async () => {
    configure();
    const first = await get(`eventId=${pilot}&limit=1`);
    expect(first.status).toBe(200);
    const result = await first.json();
    expect(result.data).toEqual([
      expect.objectContaining({
        participantRef: roster[0].participantRef,
        kkm: null,
        assignedAt: null,
        score: 80,
      }),
    ]);
    expect(JSON.stringify(result)).not.toMatch(
      /phase4_alpha|Siswa Contoh|studentName|className|Not for export|@example\.test/,
    );
    expect(result.data[0]).not.toHaveProperty("criteria");
    expect(result.pagination.nextCursor).toBeTruthy();
    const next = await get(
      `eventId=${pilot}&limit=1&cursor=${result.pagination.nextCursor}`,
    );
    expect(next.status).toBe(200);
    expect(await next.json()).toMatchObject({
      data: [
        expect.objectContaining({ participantRef: roster[4].participantRef }),
      ],
      pagination: { nextCursor: null },
    });
  });

  it("reads ordered official criterion scores only for the permitted grade page", async () => {
    configure();
    const query = `eventId=${pilot}&assignmentId=${task}&limit=1`;
    const first = await get(query, true);
    expect(first.status).toBe(200);
    const result = await first.json();
    expect(result.data).toEqual([
      expect.objectContaining({
        participantRef: roster[0].participantRef,
        score: 80,
        criteria: [
          {
            criterionId: "phase4_layout",
            criterionName: "Tata letak",
            order: 1,
            score: 3,
            maxScore: 5,
          },
          {
            criterionId: "phase4_navigation",
            criterionName: "Navigasi",
            order: 2,
            score: 5,
            maxScore: 5,
          },
        ],
      }),
    ]);
    expect(JSON.stringify(result)).not.toMatch(
      /gradeId|graderId|phase4_alpha|Private descriptor|Not for export/,
    );
    const cursor = result.pagination.nextCursor;
    expect(cursor).toBeTruthy();
    const nextQuery = `${query}&cursor=${cursor}`;
    const next = await get(nextQuery, true);
    expect(next.status).toBe(200);
    expect(await next.json()).toMatchObject({
      data: [{ participantRef: roster[4].participantRef, criteria: [] }],
      pagination: { nextCursor: null },
    });
    expect((await get(nextQuery)).status).toBe(400);
  });

  it("opts into event KKM explicitly and never returns assignments from another event", async () => {
    configure([{ ...grant, includeEventKkm: true }]);
    const res = await get(`eventId=${pilot}&assignmentId=${task}`);
    expect(res.status).toBe(200);
    const { data } = await res.json();
    expect(data).toHaveLength(2);
    expect(data[0]).toMatchObject({
      kkm: 75,
      assignedAt: null,
    });
    expect(data[0]).not.toHaveProperty("studentName");
    expect(data[0]).not.toHaveProperty("className");
    const other = await get(`eventId=${pilot}&assignmentId=${otherTask}`);
    expect(other.status).toBe(200);
    expect((await other.json()).data).toEqual([]);
  });

  it("rejects a misbound tenant, non-published event, and a disabled organization", async () => {
    configure([{ ...grant, eventId: otherEvent }]);
    expect((await get(`eventId=${otherEvent}`)).status).toBe(404);
    configure();
    expect((await get(`eventId=${sameTenantEvent}`)).status).toBe(404);
    await db.event.update({
      where: { id: pilot },
      data: { fieldId: "field_poster" },
    });
    try {
      expect((await get(`eventId=${pilot}`)).status).toBe(404);
    } finally {
      await db.event.update({
        where: { id: pilot },
        data: { fieldId: "field_uiux" },
      });
    }
    await db.event.update({ where: { id: pilot }, data: { status: "DRAFT" } });
    try {
      expect((await get(`eventId=${pilot}`)).status).toBe(404);
    } finally {
      await db.event.update({
        where: { id: pilot },
        data: { status: "PUBLISHED" },
      });
    }
    await db.organization.update({
      where: { id: tenant },
      data: { status: "DISABLED" },
    });
    try {
      expect((await get(`eventId=${pilot}`)).status).toBe(404);
    } finally {
      await db.organization.update({
        where: { id: tenant },
        data: { status: "APPROVED" },
      });
    }
  });
});
