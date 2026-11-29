import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: {
    notification: { findMany: vi.fn(), count: vi.fn() },
    teamInvite: { findMany: vi.fn() },
  },
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: mocks.db }));

import { notificationsFor } from "@/lib/notifications";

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
