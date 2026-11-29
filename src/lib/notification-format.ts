/** Teks dan tujuan notifikasi per tipe. Dipakai server (daftar) dan client (panel). */

export const notificationTypes = [
  "organization.submitted",
  "organization.resubmitted",
  "organization.approved",
  "organization.rejected",
  "organization.disabled",
  "organization.enabled",
  "member.joined",
  "member.left",
  "member.role-changed",
  "member.admin-granted",
  "member.admin-revoked",
  "trainer-request.submitted",
  "trainer-request.approved",
  "trainer-request.rejected",
  "event.transferred",
  "submission.new",
  "submission.revised",
  "revision.requested",
  "grade.published",
  "certificate.issued",
  "milestone.unlocked",
  "event.updated",
  "event.closed",
  "task.reminder",
  "survey.reminder",
  "team.invited",
  "team.invite-accepted",
  "team.invite-rejected",
  "team.removed",
  "material.transferred",
  "material.attached",
  "material.unreachable",
  "material.enrolled",
  "material.completed",
] as const;

export type NotificationType = (typeof notificationTypes)[number];

export type NotificationPayload = Record<string, string | undefined>;

export type NotificationIcon =
  | "building"
  | "refresh"
  | "check"
  | "x"
  | "user-plus"
  | "shield"
  | "book"
  | "power"
  | "calendar"
  | "file"
  | "award"
  | "users";

export type NotificationTone = "primary" | "success" | "warning" | "danger";

export type NotificationTeamInvite = {
  inviteId: string;
  eventId: string;
  eventTitle: string;
  teamName: string;
  inviterName: string;
  memberCount: number;
  maxTeamMembers: number;
  startsAt: string | null;
};

export type NotificationView = {
  title: string;
  body: string;
  href: string;
  icon: NotificationIcon;
  tone: NotificationTone;
  /** Label tautan aksi singkat pada item notifikasi (sesuai Figma). */
  actionLabel?: string;
};

export function describeNotification(
  type: string,
  payload: NotificationPayload,
): NotificationView {
  const org = payload.organizationName ?? "Organisasi";
  const name = payload.userName ?? "Anggota";
  switch (type as NotificationType) {
    case "organization.submitted":
      return {
        title: "Pengajuan organisasi baru",
        body: `${org} menunggu persetujuan.`,
        href: `/admin/persetujuan/${payload.organizationId}`,
        icon: "building",
        tone: "primary",
      };
    case "organization.resubmitted":
      return {
        title: "Pengajuan diajukan ulang",
        body: `${org} memperbaiki data pengajuan.`,
        href: `/admin/persetujuan/${payload.organizationId}`,
        icon: "refresh",
        tone: "primary",
      };
    case "organization.approved":
      return {
        title: "Organisasi disetujui",
        body: `${org} kini aktif. Bagikan kode organisasi.`,
        href: "/organisasi",
        icon: "check",
        tone: "success",
      };
    case "organization.rejected":
      return {
        title: "Pengajuan organisasi ditolak",
        body: payload.reason ?? `Pengajuan ${org} ditolak.`,
        href: "/masuk?status=ditolak",
        icon: "x",
        tone: "danger",
      };
    case "organization.disabled":
      return {
        title: "Organisasi dinonaktifkan",
        body: `${org} dinonaktifkan oleh Administrator.`,
        href: "/masuk?status=nonaktif",
        icon: "power",
        tone: "danger",
      };
    case "organization.enabled":
      return {
        title: "Organisasi diaktifkan kembali",
        body: `${org} sudah aktif kembali.`,
        href: "/ruang-kerja",
        icon: "check",
        tone: "success",
      };
    case "member.joined":
      return {
        title: "Anggota baru bergabung",
        body: `${name} bergabung memakai kode organisasi.`,
        href: "/organisasi/anggota",
        icon: "user-plus",
        tone: "success",
      };
    case "member.left":
      return {
        title: "Anggota keluar",
        body: `${name} keluar dari organisasi.`,
        href: "/organisasi/anggota",
        icon: "user-plus",
        tone: "warning",
      };
    case "member.role-changed":
      return {
        title: "Peran diperbarui",
        body: `Peran Anda di ${org} sekarang ${payload.role ?? "diperbarui"}.`,
        href: "/ruang-kerja",
        icon: "shield",
        tone: "primary",
      };
    case "member.admin-granted":
      return {
        title: "Anda dijadikan Admin Organisasi",
        body: payload.actorName
          ? `${payload.actorName} memberi Anda akses mengelola anggota, kode, dan profil organisasi.`
          : `Anda kini Admin Organisasi ${org}.`,
        href: "/organisasi",
        icon: "shield",
        tone: "primary",
      };
    case "member.admin-revoked":
      return {
        title: "Peran Anda diturunkan",
        body: `Anda kini anggota ${org}.`,
        href: "/ruang-kerja",
        icon: "shield",
        tone: "warning",
      };
    case "trainer-request.submitted":
      return {
        title: "Pengajuan akses Trainer baru",
        body: `${name} mengajukan akses Trainer untuk mengunggah materi.`,
        href: "/organisasi/anggota?tab=pengajuan",
        icon: "book",
        tone: "primary",
      };
    case "trainer-request.approved":
      return {
        title: "Pengajuan Trainer disetujui",
        body: "Anda kini Trainer dan dapat mengunggah materi.",
        href: "/ruang-kerja",
        icon: "check",
        tone: "success",
      };
    case "trainer-request.rejected": {
      const prefix = payload.actorName ? `${payload.actorName}: ` : "";
      const detail = payload.reason
        ? `${prefix}${payload.reason}`
        : "Pengajuan akses Trainer Anda ditolak.";
      const body = detail.includes("mengajukan lagi")
        ? detail
        : `${detail.replace(/\.$/, "")}. Anda dapat mengajukan lagi.`;
      return {
        title: "Pengajuan akses Trainer ditolak",
        body,
        href: "/ruang-kerja/profil",
        icon: "x",
        tone: "danger",
      };
    }
    case "event.transferred":
      return {
        title: "Acara dialihkan ke Anda",
        body: `${payload.eventTitle ?? "Acara"} kini Anda kelola.`,
        href: payload.eventId
          ? `/ruang-kerja/acara/${payload.eventId}`
          : "/ruang-kerja/acara",
        icon: "calendar",
        tone: "primary",
      };
    case "material.transferred":
      return {
        title: "Materi dialihkan ke Anda",
        body: `Materi milik ${payload.userName ?? "Trainer lain"} kini Anda kelola.`,
        href: "/ruang-kerja/materi",
        icon: "book",
        tone: "primary",
      };
    case "material.attached":
      return {
        title: "Materi pendukung baru",
        body: `${payload.materialTitle ?? "Materi"} dilampirkan ke ${payload.eventTitle ?? "acara Anda"}.`,
        href: `/ruang-kerja/acara/${payload.eventId}`,
        icon: "book",
        tone: "primary",
      };
    case "material.unreachable":
      return {
        title: "Materi tidak lagi terlampir di acara",
        body: `${payload.materialTitle ?? "Materi"} dilepas dari ${payload.eventTitle ?? "acara"} dan tidak bisa ditemukan peserta baru. Lampirkan ke acara lain atau ubah menjadi publik.`,
        href: `/ruang-kerja/materi/${payload.materialId}`,
        icon: "book",
        tone: "warning",
      };
    case "material.enrolled":
      return {
        title: "Peserta mengikuti materi",
        body: `${payload.count ?? "1"} peserta kini mengikuti ${payload.materialTitle ?? "materi Anda"}.`,
        href: `/ruang-kerja/materi/${payload.materialId}`,
        icon: "users",
        tone: "primary",
      };
    case "material.completed":
      return {
        title: "Materi selesai",
        body: `${payload.materialTitle ?? "Materi"} tersimpan di Riwayat belajar.`,
        href: `/materi/${payload.materialId}/selesai`,
        icon: "check",
        tone: "success",
      };
    case "submission.new":
      return {
        title: "Pengumpulan baru",
        body: `${name} mengumpulkan ${payload.milestoneTitle ?? "tugas"} · ${payload.eventTitle ?? ""}`,
        href: `/ruang-kerja/tugas/${payload.eventId}/nilai/${payload.submissionId}`,
        icon: "file",
        tone: "primary",
      };
    case "submission.revised":
      return {
        title: "Revisi masuk",
        body: `${name} mengirim revisi ${payload.milestoneTitle ?? ""} · ${payload.eventTitle ?? ""}`,
        href: `/ruang-kerja/tugas/${payload.eventId}/nilai/${payload.submissionId}`,
        icon: "refresh",
        tone: "primary",
      };
    case "revision.requested":
      return {
        title:
          `Tugas milestone ${payload.milestoneOrder ?? ""} perlu direvisi`.replace(
            /\s+/g,
            " ",
          ),
        body: `${payload.milestoneTitle ?? "Tugas"} · ${payload.eventTitle ?? ""} perlu diperbaiki.`,
        href: `/acara/${payload.eventId}?m=${payload.milestoneOrder ?? 1}`,
        icon: "refresh",
        tone: "warning",
        actionLabel: "Lihat revisi",
      };
    case "grade.published":
      return {
        title: "Nilai milestone telah diterbitkan",
        body: `${payload.eventTitle ?? ""} · Nilai ${payload.milestoneTitle ?? "milestone"}: ${payload.score ?? ""}`.trim(),
        href: `/acara/${payload.eventId}?m=${payload.milestoneOrder ?? 1}`,
        icon: "check",
        tone: "success",
        actionLabel: "Lihat penilaian",
      };
    case "certificate.issued":
      return {
        title: "Sertifikat Anda telah terbit",
        body: `${payload.eventTitle ?? "Acara"} · Sertifikat tersimpan otomatis di portofolio acara.`,
        href: payload.certificateNumber
          ? `/sertifikat/${encodeURIComponent(payload.certificateNumber)}/terbit`
          : "/portofolio?tab=sertifikat",
        icon: "award",
        tone: "success",
        actionLabel: "Lihat sertifikat",
      };
    case "event.updated":
      return {
        title: "Acara diperbarui",
        body: `${payload.eventTitle ?? "Acara"} · ${payload.change ?? "Ada perubahan jadwal"}`,
        href: `/acara/${payload.eventId}`,
        icon: "calendar",
        tone: "warning",
        actionLabel: "Lihat acara",
      };
    case "event.closed":
      return {
        title: "Acara ditutup lebih awal",
        body: payload.reason
          ? `${payload.eventTitle ?? "Acara"} ditutup lebih awal: ${payload.reason}`
          : `${payload.eventTitle ?? "Acara"} ditutup lebih awal oleh penyelenggara.`,
        href: `/acara/${payload.eventId}`,
        icon: "calendar",
        tone: "warning",
        actionLabel: "Lihat acara",
      };
    case "milestone.unlocked":
      return {
        title: "Milestone baru terbuka",
        body: `${payload.milestoneTitle ?? "Milestone berikutnya"} · ${payload.eventTitle ?? ""}`,
        href: `/acara/${payload.eventId}?m=${payload.milestoneOrder ?? 1}`,
        icon: "calendar",
        tone: "primary",
        actionLabel: "Lihat acara",
      };
    case "task.reminder":
      return {
        title:
          `Pengingat tugas milestone ${payload.milestoneOrder ?? ""}`.trim(),
        body:
          payload.message ??
          `${payload.milestoneTitle ?? "Tugas"} · ${payload.eventTitle ?? ""} belum dikumpulkan.`,
        href: `/acara/${payload.eventId}?m=${payload.milestoneOrder ?? 1}`,
        icon: "calendar",
        tone: "warning",
        actionLabel: "Kerjakan tugas",
      };
    case "survey.reminder":
      return {
        title:
          `Pengingat survei milestone ${payload.milestoneOrder ?? ""}`.trim(),
        body:
          payload.message ??
          `Silakan isi survei ${payload.milestoneTitle ?? "milestone"} untuk membuka milestone berikutnya.`,
        href: payload.milestoneId
          ? `/acara/${payload.eventId}/survei/${payload.milestoneId}`
          : `/acara/${payload.eventId}?m=${payload.milestoneOrder ?? 1}`,
        icon: "file",
        tone: "warning",
        actionLabel: "Isi survei",
      };
    case "team.invited":
      return {
        title: "Undangan bergabung ke tim",
        body: `${name} mengundang Anda ke ${payload.teamName ?? "tim"} · ${payload.eventTitle ?? ""}`,
        // Terima/Tolak ada di detail acara; notifikasi lama tanpa eventId jatuh ke Jelajah.
        href: payload.eventId ? `/jelajah/${payload.eventId}` : "/jelajah",
        icon: "users",
        tone: "primary",
        actionLabel: "Lihat undangan",
      };
    case "team.invite-accepted":
      return {
        title: "Undangan diterima",
        body: `${name} bergabung ke ${payload.teamName ?? "tim"}.`,
        href: `/jelajah/${payload.eventId}`,
        icon: "user-plus",
        tone: "success",
      };
    case "team.invite-rejected":
      return {
        title: "Undangan ditolak",
        body: `${name} menolak undangan ${payload.teamName ?? "tim"}.`,
        href: `/jelajah/${payload.eventId}`,
        icon: "x",
        tone: "warning",
      };
    case "team.removed":
      return {
        title: "Dikeluarkan dari tim",
        body: `Anda tidak lagi menjadi anggota ${payload.teamName ?? "tim"} · ${payload.eventTitle ?? ""}`,
        href: `/jelajah/${payload.eventId}`,
        icon: "x",
        tone: "danger",
      };
    default:
      return {
        title: "Notifikasi",
        body: "",
        href: "/",
        icon: "building",
        tone: "primary",
      };
  }
}
