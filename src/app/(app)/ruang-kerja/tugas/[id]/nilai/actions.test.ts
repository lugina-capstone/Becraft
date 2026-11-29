import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: {
    milestone: { findFirst: vi.fn() },
    enrollment: { findUnique: vi.fn() },
    submission: { count: vi.fn() },
  },
  requireAssessableEvent: vi.fn(),
  notify: vi.fn(),
}));

vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/assessment", () => ({
  requireAssessableEvent: mocks.requireAssessableEvent,
  issueCertificateIfEligible: vi.fn(),
}));
vi.mock("@/lib/notifications", () => ({ notify: mocks.notify }));

import {
  sendSurveyReminderAction,
  sendTaskReminderAction,
} from "@/app/(app)/ruang-kerja/tugas/[id]/nilai/actions";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requireAssessableEvent.mockResolvedValue({
    user: { id: "guru-1" },
    organizationId: "org-1",
    event: { id: "ev-1", title: "Desain Kantin" },
  });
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
    expect(mocks.notify).toHaveBeenCalledWith(
      ["u-1"],
      "task.reminder",
      expect.objectContaining({
        eventId: "ev-1",
        milestoneId: "m-3",
        milestoneOrder: "3",
      }),
    );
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
    expect(mocks.notify).not.toHaveBeenCalled();
  });

  it("menolak pesan pengingat yang terlalu pendek", async () => {
    const res = await sendTaskReminderAction({
      eventId: "ev-1",
      milestoneId: "m-3",
      userId: "u-1",
      message: "Halo",
    });

    expect(res.error).toMatch(/minimal 10/);
    expect(mocks.requireAssessableEvent).not.toHaveBeenCalled();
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
    expect(mocks.notify).toHaveBeenCalledWith(
      ["u-1"],
      "survey.reminder",
      expect.objectContaining({
        eventId: "ev-1",
        milestoneId: "m-2",
        milestoneOrder: "2",
      }),
    );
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
    expect(mocks.notify).not.toHaveBeenCalled();
  });
});
