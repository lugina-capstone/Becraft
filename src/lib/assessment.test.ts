import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  findFirst: vi.fn(),
  requirePermission: vi.fn(),
  notFound: vi.fn(() => {
    throw new Error("NOT_FOUND");
  }),
}));

vi.mock("server-only", () => ({}));
vi.mock("next/navigation", () => ({ notFound: mocks.notFound }));
vi.mock("@/lib/db", () => ({ db: { event: { findFirst: mocks.findFirst } } }));
vi.mock("@/lib/notifications", () => ({ notify: vi.fn() }));
vi.mock("@/lib/session", () => ({
  requirePermission: mocks.requirePermission,
}));

import {
  requireAssessableEvent,
  requireOwnAssessableEvent,
} from "@/lib/assessment";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requirePermission.mockResolvedValue({
    id: "guru-a",
    membership: { organization: { id: "org" } },
  });
});

describe("requireAssessableEvent", () => {
  it("mencari acara terbit di organisasi penilai tanpa membatasi pembuatnya", async () => {
    mocks.findFirst.mockResolvedValue({ id: "acara-1", creatorId: "guru-a" });

    const ctx = await requireAssessableEvent("acara-1");

    expect(mocks.requirePermission).toHaveBeenCalledWith("assessment:manage");
    expect(mocks.findFirst).toHaveBeenCalledWith({
      where: {
        id: "acara-1",
        organizationId: "org",
        status: { not: "DRAFT" },
      },
    });
    expect(ctx.isOwner).toBe(true);
  });

  it("mengizinkan acara buatan pengajar lain di organisasi yang sama", async () => {
    mocks.findFirst.mockResolvedValue({
      id: "acara-rekan",
      creatorId: "guru-b",
    });

    const ctx = await requireAssessableEvent("acara-rekan");

    expect(ctx.user.id).toBe("guru-a");
    expect(ctx.isOwner).toBe(false);
  });

  it("menolak acara di luar organisasi atau yang masih draf", async () => {
    mocks.findFirst.mockResolvedValue(null);

    await expect(requireAssessableEvent("acara-lain")).rejects.toThrow(
      "NOT_FOUND",
    );
  });
});

describe("requireOwnAssessableEvent", () => {
  it("menerima acara buatan pengajar yang login", async () => {
    mocks.findFirst.mockResolvedValue({ id: "acara-1", creatorId: "guru-a" });

    await expect(requireOwnAssessableEvent("acara-1")).resolves.toMatchObject({
      isOwner: true,
    });
  });

  it("menolak acara buatan pengajar lain di organisasi yang sama", async () => {
    mocks.findFirst.mockResolvedValue({
      id: "acara-rekan",
      creatorId: "guru-b",
    });

    await expect(requireOwnAssessableEvent("acara-rekan")).rejects.toThrow(
      "NOT_FOUND",
    );
  });
});
