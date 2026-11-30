import type { Metadata } from "next";
import Link from "next/link";

import { requireHomeRole } from "@/app/(app)/home-guard";
import { ProfileForm } from "@/app/(app)/profil/_components/profile-form";
import { db } from "@/lib/db";
import { roleLabels } from "@/lib/rbac";

export const metadata: Metadata = { title: "Edit informasi profil" };

export default async function EditTeacherProfilePage() {
  const user = await requireHomeRole(["GURU", "ASESOR", "TRAINER"]);
  const detail = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: {
      phone: true,
      accounts: { select: { providerId: true } },
    },
  });
  const google = detail.accounts.some((a) => a.providerId === "google");
  const roleLabel = roleLabels[user.membership!.role];

  return (
    <div className="flex flex-col gap-4">
      <nav className="text-small text-muted-foreground" aria-label="Breadcrumb">
        Akun /{" "}
        <Link href="/ruang-kerja/profil" className="hover:text-foreground">
          Profil
        </Link>{" "}
        / Edit informasi
      </nav>
      <ProfileForm
        initial={{
          name: user.name,
          phone: detail.phone,
          avatarFileId: user.avatarFileId,
          avatarUrl: user.avatarFileId
            ? `/api/files/${user.avatarFileId}`
            : null,
        }}
        email={user.email}
        emailNote={
          google
            ? "Terhubung via Google · tidak dapat diubah langsung."
            : "Terdaftar manual dengan email dan kata sandi · tidak dapat diubah langsung."
        }
        cancelHref="/ruang-kerja/profil"
        roleLabel={roleLabel}
        variant="teacher"
      />
    </div>
  );
}
