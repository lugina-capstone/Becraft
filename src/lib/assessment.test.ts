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

import { requireAssessableEvent } from "@/lib/assessment";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.requirePermission.mockResolvedValue({
    id: "guru-a",
    membership: { organization: { id: "org" } },
  });
});

describe("requireAssessableEvent", () => {
  it("hanya mencari acara terbit buatan pengajar yang login", async () => {
    mocks.findFirst.mockResolvedValue({ id: "acara-1" });

    await requireAssessableEvent("acara-1");

    expect(mocks.requirePermission).toHaveBeenCalledWith("assessment:manage");
    expect(mocks.findFirst).toHaveBeenCalledWith({
      where: {
        id: "acara-1",
        organizationId: "org",
        creatorId: "guru-a",
        status: { not: "DRAFT" },
      },
    });
  });

  it("menolak acara buatan pengajar lain di organisasi yang sama", async () => {
    mocks.findFirst.mockResolvedValue(null);

    await expect(requireAssessableEvent("acara-rekan")).rejects.toThrow(
      "NOT_FOUND",
    );
  });
});
