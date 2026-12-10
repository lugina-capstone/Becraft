import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: {
    milestone: { findFirst: vi.fn() },
    enrollment: { findUnique: vi.fn() },
    submission: {
      count: vi.fn(),
      findUnique: vi.fn(),
      update: vi.fn(),
    },
    grade: { create: vi.fn() },
    notification: { findFirst: vi.fn(), create: vi.fn() },
    $queryRaw: vi.fn(),
    gradeDraft: {
      upsert: vi.fn(),
      deleteMany: vi.fn(),
    },
    $transaction: vi.fn(),
  },
  requireAssessableEvent: vi.fn(),
  requireOwnAssessableEvent: vi.fn(),
  issueCertificateIfEligible: vi.fn(),
  notify: vi.fn(),
}));

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/assessment", () => ({
  requireAssessableEvent: mocks.requireAssessableEvent,
  requireOwnAssessableEvent: mocks.requireOwnAssessableEvent,
  issueCertificateIfEligible: mocks.issueCertificateIfEligible,
}));
vi.mock("@/lib/notifications", () => ({
  notify: mocks.notify,
  emailNotification: vi.fn(),
}));

import {
  gradeSubmissionAction,
  saveGradeDraftAction,
  sendSurveyReminderAction,
  sendTaskReminderAction,
} from "@/app/(app)/ruang-kerja/tugas/[id]/nilai/actions";

beforeEach(() => {
  vi.clearAllMocks();
  const ctx = {
    user: { id: "guru-1" },
    organizationId: "org-1",
    event: { id: "ev-1", title: "Desain Kantin" },
  };
  mocks.requireAssessableEvent.mockResolvedValue(ctx);
  mocks.requireOwnAssessableEvent.mockResolvedValue(ctx);
  mocks.db.$transaction.mockImplementation((arg: unknown) =>
    typeof arg === "function" ? arg(mocks.db) : Promise.resolve([]),
  );
  mocks.db.notification.findFirst.mockResolvedValue(null);
});

describe("sendTaskReminderAction", () => {
  it("mengirim notifikasi task.reminder bila peserta belum mengumpulkan", async () => {
    mocks.db.milestone.findFirst.mockResolvedValue({
      id: "m-3",
      order: 3,
      title: "Desain Antarmuka",
    });
    mocks.db.enrollment.findUnique.mockResolvedValue({ id: "en-1" });
    mocks.db.submission.count.mockResolvedValue(0);

    const res = await sendTaskReminderAction({
      eventId: "ev-1",
      milestoneId: "m-3",
      userId: "u-1",
      message: "Halo Aisyah, silakan kirim tugas Milestone 3 sebelum tenggat.",
    });

    expect(res.ok).toBe(true);
    expect(mocks.db.$queryRaw).toHaveBeenCalledTimes(1);
    expect(mocks.db.notification.create).toHaveBeenCalledWith({
      data: {
        userId: "u-1",
        type: "task.reminder",
        payload: expect.objectContaining({
          eventId: "ev-1",
          milestoneId: "m-3",
          milestoneOrder: "3",
        }),
      },
    });
  });

  it("menolak bila peserta sudah mengumpulkan tugas", async () => {
    mocks.db.milestone.findFirst.mockResolvedValue({
      id: "m-3",
      order: 3,
      title: "Desain Antarmuka",
    });
    mocks.db.enrollment.findUnique.mockResolvedValue({ id: "en-1" });
    mocks.db.submission.count.mockResolvedValue(1);

    const res = await sendTaskReminderAction({
      eventId: "ev-1",
      milestoneId: "m-3",
      userId: "u-1",
      message: "Halo Aisyah, silakan kirim tugas Milestone 3 sebelum tenggat.",
    });

    expect(res.ok).toBeUndefined();
    expect(res.error).toMatch(/sudah mengumpulkan/);
    expect(mocks.db.notification.create).not.toHaveBeenCalled();
  });

  it("menolak pengingat tugas kedua dalam 24 jam untuk peserta dan milestone yang sama", async () => {
    mocks.db.milestone.findFirst.mockResolvedValue({
      id: "m-3",
      order: 3,
      title: "Desain Antarmuka",
    });
    mocks.db.enrollment.findUnique.mockResolvedValue({ id: "en-1" });
    mocks.db.submission.count.mockResolvedValue(0);
    mocks.db.notification.findFirst.mockResolvedValue({
      createdAt: new Date(Date.now() - 60 * 60 * 1000),
    });

    const res = await sendTaskReminderAction({
      eventId: "ev-1",
      milestoneId: "m-3",
      userId: "u-1",
      message: "Halo Aisyah, silakan kirim tugas Milestone 3 sebelum tenggat.",
    });

    expect(res.ok).toBeUndefined();
    expect(res.error).toMatch(/24 jam terakhir/);
    expect(mocks.db.notification.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          userId: "u-1",
          type: "task.reminder",
          payload: { path: ["milestoneId"], equals: "m-3" },
        }),
      }),
    );
    expect(mocks.db.notification.create).not.toHaveBeenCalled();
  });

  it("menolak pesan pengingat yang terlalu pendek", async () => {
    const res = await sendTaskReminderAction({
      eventId: "ev-1",
      milestoneId: "m-3",
      userId: "u-1",
      message: "Halo",
    });

    expect(res.error).toMatch(/minimal 10/);
    expect(mocks.requireOwnAssessableEvent).not.toHaveBeenCalled();
  });

  it("hanya pembuat acara yang boleh mengirim pengingat", async () => {
    mocks.requireOwnAssessableEvent.mockRejectedValue(new Error("NOT_FOUND"));
    const input = {
      eventId: "ev-1",
      milestoneId: "m-3",
      userId: "u-1",
      message: "Halo Aisyah, silakan kirim tugas Milestone 3 sebelum tenggat.",
    };

    await expect(sendTaskReminderAction(input)).rejects.toThrow("NOT_FOUND");
    await expect(sendSurveyReminderAction(input)).rejects.toThrow("NOT_FOUND");
    expect(mocks.requireAssessableEvent).not.toHaveBeenCalled();
    expect(mocks.db.notification.create).not.toHaveBeenCalled();
  });
});

describe("sendSurveyReminderAction", () => {
  it("mengirim notifikasi survey.reminder bila survei belum diisi", async () => {
    mocks.db.milestone.findFirst.mockResolvedValue({
      id: "m-2",
      order: 2,
      title: "Alur Desain",
      survey: { id: "s-2", responses: [] },
    });
    mocks.db.enrollment.findUnique.mockResolvedValue({ id: "en-1" });

    const res = await sendSurveyReminderAction({
      eventId: "ev-1",
      milestoneId: "m-2",
      userId: "u-1",
      message: "Halo Dimas, silakan lengkapi survei milestone 2.",
    });

    expect(res.ok).toBe(true);
    expect(mocks.db.$queryRaw).toHaveBeenCalledTimes(1);
    expect(mocks.db.notification.create).toHaveBeenCalledWith({
      data: {
        userId: "u-1",
        type: "survey.reminder",
        payload: expect.objectContaining({
          eventId: "ev-1",
          milestoneId: "m-2",
          milestoneOrder: "2",
        }),
      },
    });
  });

  it("menolak bila peserta sudah mengisi survei", async () => {
    mocks.db.milestone.findFirst.mockResolvedValue({
      id: "m-2",
      order: 2,
      title: "Alur Desain",
      survey: { id: "s-2", responses: [{ id: "resp-1" }] },
    });
    mocks.db.enrollment.findUnique.mockResolvedValue({ id: "en-1" });

    const res = await sendSurveyReminderAction({
      eventId: "ev-1",
      milestoneId: "m-2",
      userId: "u-1",
      message: "Halo Dimas, silakan lengkapi survei milestone 2.",
    });

    expect(res.ok).toBeUndefined();
    expect(res.error).toMatch(/sudah mengisi survei/);
    expect(mocks.db.notification.create).not.toHaveBeenCalled();
  });

  it("menolak pengingat survei kedua dalam 24 jam untuk peserta dan milestone yang sama", async () => {
    mocks.db.milestone.findFirst.mockResolvedValue({
      id: "m-2",
      order: 2,
      title: "Alur Desain",
      survey: { id: "s-2", responses: [] },
    });
    mocks.db.enrollment.findUnique.mockResolvedValue({ id: "en-1" });
    mocks.db.notification.findFirst.mockResolvedValue({
      createdAt: new Date(Date.now() - 60 * 60 * 1000),
    });

    const res = await sendSurveyReminderAction({
      eventId: "ev-1",
      milestoneId: "m-2",
      userId: "u-1",
      message: "Halo Dimas, silakan lengkapi survei milestone 2.",
    });

    expect(res.ok).toBeUndefined();
    expect(res.error).toMatch(/24 jam terakhir/);
    expect(mocks.db.notification.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ type: "survey.reminder" }),
      }),
    );
    expect(mocks.db.notification.create).not.toHaveBeenCalled();
  });
});

describe("saveGradeDraftAction & gradeSubmissionAction", () => {
  const pendingSub = {
    id: "sub-1",
    milestoneId: "m-1",
    userId: "u-1",
    version: 1,
    status: "SUBMITTED",
    user: { name: "Aisyah" },
    revisionRequest: null,
    milestone: {
      id: "m-1",
      order: 1,
      title: "Riset Pengguna",
      eventId: "ev-1",
      event: { id: "ev-1", title: "Desain Kantin" },
      rubric: { criteria: [{ id: "c-1" }, { id: "c-2" }] },
    },
  };

  it("menyimpan draf skor parsial & umpan balik di grade_drafts tanpa menyentuh grades", async () => {
    mocks.db.submission.findUnique.mockResolvedValue(pendingSub);
    mocks.db.submission.count.mockResolvedValue(0);
    const savedAt = new Date("2026-11-29T08:00:00Z");
    mocks.db.gradeDraft.upsert.mockResolvedValue({ updatedAt: savedAt });

    const res = await saveGradeDraftAction("sub-1", {
      scores: [
        { criterionId: "c-1", score: 4 },
        { criterionId: "unknown", score: 5 },
      ],
      feedback: "Struktur riset cukup baik, tinggal diperdalam.",
    });

    expect(res.ok).toBe(true);
    expect(res.savedAt).toBe(savedAt.toISOString());
    expect(mocks.db.gradeDraft.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          submissionId_graderId: { submissionId: "sub-1", graderId: "guru-1" },
        },
        create: expect.objectContaining({
          graderId: "guru-1",
          scores: { "c-1": 4 },
          feedback: "Struktur riset cukup baik, tinggal diperdalam.",
        }),
      }),
    );
    expect(mocks.db.grade.create).not.toHaveBeenCalled();
  });

  it("menghapus draf bila skor dan umpan balik kosong", async () => {
    mocks.db.submission.findUnique.mockResolvedValue(pendingSub);
    mocks.db.submission.count.mockResolvedValue(0);

    const res = await saveGradeDraftAction("sub-1", {
      scores: [],
      feedback: "   ",
    });

    expect(res.ok).toBe(true);
    expect(mocks.db.gradeDraft.deleteMany).toHaveBeenCalledWith({
      where: { submissionId: "sub-1", graderId: "guru-1" },
    });
    expect(mocks.db.gradeDraft.upsert).not.toHaveBeenCalled();
  });

  it("memisahkan draf tiap penilai pada kiriman yang sama", async () => {
    mocks.db.submission.findUnique.mockResolvedValue(pendingSub);
    mocks.db.submission.count.mockResolvedValue(0);
    mocks.db.gradeDraft.upsert.mockResolvedValue({ updatedAt: new Date() });
    const input = { scores: [{ criterionId: "c-1", score: 3 }], feedback: "" };

    await saveGradeDraftAction("sub-1", input);
    mocks.requireAssessableEvent.mockResolvedValue({
      user: { id: "asesor-2" },
      organizationId: "org-1",
      event: { id: "ev-1", title: "Desain Kantin" },
    });
    await saveGradeDraftAction("sub-1", input);

    const keys = mocks.db.gradeDraft.upsert.mock.calls.map(
      ([arg]) => arg.where.submissionId_graderId,
    );
    expect(keys).toEqual([
      { submissionId: "sub-1", graderId: "guru-1" },
      { submissionId: "sub-1", graderId: "asesor-2" },
    ]);
    expect(
      mocks.db.gradeDraft.upsert.mock.calls[1]![0].update,
    ).not.toHaveProperty("graderId");
  });

  it("menghapus gradeDraft secara atomik saat nilai resmi dikirim", async () => {
    mocks.db.submission.findUnique.mockResolvedValue(pendingSub);
    mocks.db.submission.count.mockResolvedValue(0);

    const res = await gradeSubmissionAction("sub-1", {
      scores: [
        { criterionId: "c-1", score: 5 },
        { criterionId: "c-2", score: 4 },
      ],
      feedback: "Sangat baik!",
    });

    expect(res.ok).toBe(true);
    expect(mocks.db.gradeDraft.deleteMany).toHaveBeenCalledWith({
      where: { submissionId: "sub-1" },
    });
    expect(mocks.db.$transaction).toHaveBeenCalledTimes(1);
    expect(mocks.issueCertificateIfEligible).toHaveBeenCalledWith(
      "ev-1",
      "u-1",
    );
  });

  it("mencatat penilai dari akun yang mengirim nilai, bukan pembuat acara", async () => {
    mocks.requireAssessableEvent.mockResolvedValue({
      user: { id: "asesor-2" },
      organizationId: "org-1",
      event: { id: "ev-1", title: "Desain Kantin", creatorId: "guru-1" },
      isOwner: false,
    });
    mocks.db.submission.findUnique.mockResolvedValue(pendingSub);
    mocks.db.submission.count.mockResolvedValue(0);

    const res = await gradeSubmissionAction("sub-1", {
      scores: [
        { criterionId: "c-1", score: 4 },
        { criterionId: "c-2", score: 4 },
      ],
      feedback: "Sudah baik.",
    });

    expect(res.ok).toBe(true);
    expect(mocks.db.grade.create).toHaveBeenCalledTimes(1);
    expect(mocks.db.grade.create.mock.calls[0]![0].data.graderId).toBe(
      "asesor-2",
    );
  });
});
