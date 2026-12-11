import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  db: { event: { findFirst: vi.fn() } },
  getCurrentUser: vi.fn(),
  loadEventResults: vi.fn(),
}));

vi.mock("@/lib/db", () => ({ db: mocks.db }));
vi.mock("@/lib/session", () => ({ getCurrentUser: mocks.getCurrentUser }));
vi.mock("@/lib/event-results", () => ({
  loadEventResults: mocks.loadEventResults,
}));
vi.mock("@/lib/rbac", () => ({ hasPermission: () => true }));
vi.mock("@/lib/user-rate-limit", () => ({
  limitUserAction: async () => null,
}));

import { GET } from "@/app/api/acara/[id]/laporan/excel/route";

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getCurrentUser.mockResolvedValue({
    id: "asesor-2",
    membership: { organization: { id: "org-1", name: "SMK Nusantara" } },
  });
});

describe("GET /api/acara/[id]/laporan/excel", () => {
  it("menolak pengajar organisasi yang bukan pembuat acara", async () => {
    mocks.db.event.findFirst.mockResolvedValue(null);

    const res = await GET(
      new Request("http://localhost/api/acara/ev-1/laporan/excel"),
      { params: Promise.resolve({ id: "ev-1" }) },
    );

    expect(res.status).toBe(404);
    expect(mocks.db.event.findFirst.mock.calls[0]![0].where).toMatchObject({
      id: "ev-1",
      organizationId: "org-1",
      creatorId: "asesor-2",
    });
    expect(mocks.loadEventResults).not.toHaveBeenCalled();
  });
});
