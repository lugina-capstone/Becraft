import { roleLabels } from "@/lib/rbac";

/** Jenis notifikasi yang dikirim saat peran anggota berubah lewat Admin Organisasi. */
export const ROLE_NOTICE_TYPES = [
  "member.role-changed",
  "trainer-request.approved",
] as const;

type RoleNotification = {
  id: string;
  type: string;
  payload: unknown;
  readAt: Date | null;
  createdAt: Date;
};

/**
 * Keterangan "Peran Anda kini Trainer" dari notifikasi perubahan peran terakhir
 * di organisasi ini. `null` jika perubahan terakhir bukan menjadi Trainer atau
 * notifikasinya sudah dibaca, sehingga sambutan hanya tampil sekali.
 */
export function trainerRoleNotice(
  notifications: RoleNotification[],
  organizationId: string,
): { id: string; actorName: string | null; changedAt: Date } | null {
  const latest = notifications
    .filter((n) => payloadOf(n).organizationId === organizationId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  if (!latest || latest.readAt) return null;
  const payload = payloadOf(latest);
  if (
    latest.type === "member.role-changed" &&
    payload.role !== roleLabels.TRAINER
  )
    return null;
  return {
    id: latest.id,
    actorName: payload.actorName ?? null,
    changedAt: latest.createdAt,
  };
}

function payloadOf(n: RoleNotification): Record<string, string | undefined> {
  return n.payload && typeof n.payload === "object"
    ? (n.payload as Record<string, string | undefined>)
    : {};
}
