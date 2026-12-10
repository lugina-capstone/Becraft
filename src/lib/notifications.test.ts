import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: {
    notification: { findMany: vi.fn(), count: vi.fn(), createMany: vi.fn() },
    teamInvite: { findMany: vi.fn() },
    user: { findMany: vi.fn() },
  },
  sendNoticeEmail: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/organization-email", () => ({
  sendNoticeEmail: mocks.sendNoticeEmail,
}));

import { describeNotification } from "@/lib/notification-format";
import { notificationsFor, notify } from "@/lib/notifications";

const invite = {
  id: "inv-1",
  createdAt: new Date("2026-11-20T00:00:00Z"),
  team: {
    eventId: "ev-1",
    name: "Tim A",
    leader: { name: "Ketua" },
    event: { id: "ev-1", title: "Acara", startsAt: null, maxTeamMembers: 3 },
    _count: { members: 1 },
  },
};

beforeEach(() => vi.clearAllMocks());

describe("notificationsFor", () => {
  it("menampilkan undangan tanpa baris notifikasi tetapi tidak menghitungnya belum dibaca", async () => {
    mocks.db.notification.findMany.mockResolvedValue([]);
    mocks.db.notification.count.mockResolvedValue(0);
    mocks.db.teamInvite.findMany.mockResolvedValue([invite]);
    const { items, unread } = await notificationsFor("u1");
    expect(unread).toBe(0);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: "invite:inv-1",
      read: true,
      teamInvite: { inviteId: "inv-1", teamName: "Tim A" },
    });
  });

  it("menempelkan undangan ke notifikasinya sendiri dan menghitung baris yang belum dibaca saja", async () => {
    mocks.db.notification.findMany.mockResolvedValue([
      {
        id: "n1",
        type: "team.invited",
        createdAt: new Date("2026-11-21T00:00:00Z"),
        readAt: null,
        payload: { inviteId: "inv-1", eventId: "ev-1", userName: "Ketua" },
      },
    ]);
    mocks.db.notification.count.mockResolvedValue(1);
    mocks.db.teamInvite.findMany.mockResolvedValue([invite]);
    const { items, unread } = await notificationsFor("u1");
    expect(unread).toBe(1);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: "n1",
      read: false,
      teamInvite: { inviteId: "inv-1" },
    });
  });
});

describe("describeNotification (Guru / Asesor Tahap 1)", () => {
  it("memformat pengingat tugas dan pengingat survei dengan tautan yang tepat", () => {
    const task = describeNotification("task.reminder", {
      eventId: "ev-1",
      milestoneOrder: "3",
      message: "Segera kumpulkan tugas M3.",
    });
    expect(task.title).toBe("Pengingat tugas milestone 3");
    expect(task.href).toBe("/acara/ev-1?m=3");

    const survey = describeNotification("survey.reminder", {
      eventId: "ev-1",
      milestoneId: "m-2",
      milestoneOrder: "2",
      message: "Isi survei M2.",
    });
    expect(survey.title).toBe("Pengingat survei milestone 2");
    expect(survey.href).toBe("/acara/ev-1/survei/m-2");
  });

  it("memformat penolakan pengajuan Trainer beserta ajakan mengajukan lagi", () => {
    const rejected = describeNotification("trainer-request.rejected", {
      actorName: "Hendra Wijaya",
      reason: "materi belum sesuai kurikulum",
    });
    expect(rejected.title).toBe("Pengajuan akses Trainer ditolak");
    expect(rejected.body).toContain(
      "Hendra Wijaya: materi belum sesuai kurikulum",
    );
    expect(rejected.body).toContain("Anda dapat mengajukan lagi.");
  });
});

describe("notify", () => {
  it("mengirim email untuk nilai yang terbit", async () => {
    mocks.db.user.findMany.mockResolvedValue([{ email: "peserta@x.test" }]);
    await notify(["u1"], "grade.published", {
      eventId: "ev-1",
      eventTitle: "Acara",
      milestoneTitle: "Proposal",
      milestoneOrder: "2",
      score: "80",
    });
    await vi.waitFor(() =>
      expect(mocks.sendNoticeEmail).toHaveBeenCalledWith({
        to: "peserta@x.test",
        subject: "Nilai milestone telah diterbitkan",
        paragraphs: ["Acara – Nilai Proposal: 80"],
        link: { label: "Lihat penilaian", path: "/acara/ev-1?m=2" },
      }),
    );
  });

  it("tidak mengirim email untuk jenis notifikasi lain", async () => {
    await notify(["u1"], "submission.new", { eventId: "ev-1" });
    expect(mocks.db.notification.createMany).toHaveBeenCalled();
    expect(mocks.db.user.findMany).not.toHaveBeenCalled();
  });
});
