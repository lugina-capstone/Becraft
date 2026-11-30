import { describe, expect, it } from "vitest";

import { trainerRoleNotice } from "@/lib/trainer-welcome";

const at = (day: number) => new Date(Date.UTC(2026, 10, day));
const changed = (role: string, day: number, organizationId = "org-1") => ({
  id: `n-${day}`,
  readAt: null as Date | null,
  type: "member.role-changed",
  payload: { organizationId, role, actorName: "Hendra Wijaya" },
  createdAt: at(day),
});

describe("trainerRoleNotice", () => {
  it("mengembalikan pengubah dan waktu saat peran terakhir menjadi Trainer", () => {
    expect(trainerRoleNotice([changed("Trainer", 10)], "org-1")).toEqual({
      id: "n-10",
      actorName: "Hendra Wijaya",
      changedAt: at(10),
    });
  });

  it("menerima persetujuan pengajuan Trainer", () => {
    const notice = trainerRoleNotice(
      [
        {
          id: "n-12",
          readAt: null,
          type: "trainer-request.approved",
          payload: { organizationId: "org-1", actorName: "Hendra Wijaya" },
          createdAt: at(12),
        },
      ],
      "org-1",
    );
    expect(notice?.changedAt).toEqual(at(12));
  });

  it("null jika perubahan terakhir bukan menjadi Trainer", () => {
    expect(
      trainerRoleNotice([changed("Trainer", 10), changed("Guru", 11)], "org-1"),
    ).toBeNull();
  });

  it("mengabaikan notifikasi organisasi lain dan notifikasi lama tanpa nama pengubah", () => {
    expect(
      trainerRoleNotice([changed("Trainer", 10, "org-2")], "org-1"),
    ).toBeNull();
    expect(
      trainerRoleNotice(
        [
          {
            id: "n-10",
            readAt: null,
            type: "member.role-changed",
            payload: { organizationId: "org-1", role: "Trainer" },
            createdAt: at(10),
          },
        ],
        "org-1",
      ),
    ).toEqual({ id: "n-10", actorName: null, changedAt: at(10) });
  });

  it("null jika notifikasi perubahan peran terakhir sudah dibaca", () => {
    expect(
      trainerRoleNotice(
        [{ ...changed("Trainer", 10), readAt: at(11) }],
        "org-1",
      ),
    ).toBeNull();
  });
});
