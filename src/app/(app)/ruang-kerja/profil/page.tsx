import {
  CircleCheckIcon,
  MailIcon,
  PencilIcon,
  ShieldCheckIcon,
  SparklesIcon,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { requireHomeRole } from "@/app/(app)/home-guard";
import { ChangePasswordDialog } from "@/app/(app)/profil/_components/change-password-dialog";
import { SavedProfileBanner } from "@/app/(app)/profil/_components/saved-banner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { GoogleLogo } from "@/components/ui/google-button";
import { OrgLogo, initialsOf } from "@/components/ui/org-logo";
import type { OrganizationType } from "@/generated/prisma/enums";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";
import { roleLabels } from "@/lib/rbac";
import { formatPhone } from "@/lib/validations/profile";

import { TrainerRequestCard } from "./_components/trainer-request-card";

export const metadata: Metadata = { title: "Profil" };

const ORG_TYPE_LABEL: Record<OrganizationType, string> = {
  SEKOLAH_UNIVERSITAS: "Sekolah/Universitas",
  LEMBAGA: "Lembaga",
  PERUSAHAAN: "Perusahaan",
  INSTANSI_LAINNYA: "Instansi Lainnya",
};

function InfoRow({
  label,
  value,
  note,
  badge,
}: {
  label: string;
  value: string;
  note: string;
  badge?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 py-3">
      <dt className="flex items-center justify-between gap-2 text-caption text-muted-foreground">
        {label}
        {badge}
      </dt>
      <dd className="text-body-strong break-words text-foreground">{value}</dd>
      <dd className="text-caption text-muted-foreground">{note}</dd>
    </div>
  );
}

export default async function TeacherProfilePage({
  searchParams,
}: PageProps<"/ruang-kerja/profil">) {
  const user = await requireHomeRole(["GURU", "ASESOR", "TRAINER"]);
  const membership = user.membership!;
  const [detail, request, params] = await Promise.all([
    db.user.findUniqueOrThrow({
      where: { id: user.id },
      select: {
        phone: true,
        emailVerified: true,
        createdAt: true,
        updatedAt: true,
        accounts: { select: { providerId: true, updatedAt: true } },
        membership: {
          select: {
            createdAt: true,
            organization: {
              select: { type: true, logoFileId: true },
            },
          },
        },
      },
    }),
    db.trainerRequest.findFirst({
      where: {
        userId: user.id,
        organizationId: membership.organization.id,
        status: { not: "CANCELLED" },
      },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        status: true,
        plannedMaterial: true,
        rejectionReason: true,
      },
    }),
    searchParams,
  ]);

  const saved = params.tersimpan === "1";
  const credential = detail.accounts.find((a) => a.providerId === "credential");
  const google = detail.accounts.some((a) => a.providerId === "google");
  const hasPassword = Boolean(credential);
  const avatarUrl = user.avatarFileId
    ? `/api/files/${user.avatarFileId}`
    : null;
  const orgLogoUrl = detail.membership?.organization.logoFileId
    ? `/api/files/${detail.membership.organization.logoFileId}`
    : null;
  const phone = detail.phone ? formatPhone(detail.phone) : null;
  const role = roleLabels[membership.role];

  return (
    <div className="flex flex-col gap-6">
      {saved && <SavedProfileBanner />}
      <div className="flex flex-col gap-3">
        <nav
          className="text-small text-muted-foreground"
          aria-label="Breadcrumb"
        >
          Akun / Profil {role.toLowerCase()} /{" "}
          {hasPassword ? "Akun manual" : "Akun Google"}
        </nav>
        <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-display text-foreground">Profil</h1>
              {saved && (
                <Badge tone="success">
                  <SparklesIcon aria-hidden="true" />
                  Baru diperbarui
                </Badge>
              )}
            </div>
            <p className="text-body text-muted-foreground">
              {hasPassword
                ? "Kelola informasi umum akun manual Anda, keamanan kata sandi, dan informasi organisasi."
                : "Kelola informasi umum akun dan informasi organisasi Anda."}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            {hasPassword && <ChangePasswordDialog placement="header" />}
            <Link href="/ruang-kerja/profil/edit" className={buttonVariants()}>
              <PencilIcon aria-hidden="true" />
              Edit informasi
            </Link>
          </div>
        </header>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="flex flex-col gap-6">
          <section className="flex flex-col gap-4 rounded-2xl border border-border bg-card p-5 sm:flex-row sm:items-center sm:p-6">
            <Avatar className="size-16 shrink-0">
              {avatarUrl && <AvatarImage src={avatarUrl} alt={user.name} />}
              <AvatarFallback className="bg-primary-500 text-h2 text-inverse">
                {initialsOf(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex min-w-0 flex-col gap-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-display break-words text-foreground">
                  {user.name}
                </h2>
                <Badge tone="primary">{role}</Badge>
                <Badge tone="neutral">
                  {hasPassword ? "Akun manual" : "Akun Google"}
                </Badge>
              </div>
              <span className="text-small break-all text-muted-foreground">
                {[user.email, phone].filter(Boolean).join(" · ")}
              </span>
            </div>
          </section>

          <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-5 sm:p-6">
            <h2 className="text-h2 text-foreground">Informasi umum akun</h2>
            <dl className="flex flex-col divide-y divide-border">
              <InfoRow
                label="Nama lengkap"
                value={user.name}
                note="Ditampilkan pada rincian acara dan umpan balik penilaian peserta."
              />
              <InfoRow
                label="Alamat email"
                value={user.email}
                note={
                  google
                    ? "Terhubung via Google."
                    : "Terdaftar manual dengan email dan kata sandi (tidak terhubung ke Google)."
                }
                badge={
                  detail.emailVerified && (
                    <Badge tone="success" size="sm">
                      <ShieldCheckIcon aria-hidden="true" />
                      Terverifikasi
                    </Badge>
                  )
                }
              />
              <InfoRow
                label="Nomor HP"
                value={phone ?? "Belum diisi"}
                note="Opsional — digunakan untuk koordinasi kegiatan."
              />
              <InfoRow
                label="Peran"
                value={role}
                note={`Akun Anda terdaftar sebagai ${role} di ${membership.organization.name}.`}
              />
            </dl>
          </section>
        </div>

        <aside className="flex flex-col gap-6">
          <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
            <h2 className="text-h3 text-foreground">Organisasi</h2>
            <div className="flex items-center gap-3">
              <OrgLogo
                name={membership.organization.name}
                src={orgLogoUrl}
                className="size-10 shrink-0 rounded-lg"
              />
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-body-strong text-foreground">
                  {membership.organization.name}
                </span>
                {detail.membership?.organization.type && (
                  <span className="text-caption text-muted-foreground">
                    {ORG_TYPE_LABEL[detail.membership.organization.type]}
                  </span>
                )}
              </div>
            </div>
            <dl className="flex flex-col gap-2 text-small">
              <div className="flex justify-between gap-2">
                <dt className="text-label">Peran</dt>
                <dd className="text-small-strong">
                  {role}
                  {membership.isAdmin ? " · Admin" : ""}
                </dd>
              </div>
              {detail.membership && (
                <div className="flex justify-between gap-2">
                  <dt className="text-label">Bergabung</dt>
                  <dd className="text-small-strong">
                    {formatDate(detail.membership.createdAt)}
                  </dd>
                </div>
              )}
            </dl>
            {membership.role === "TRAINER" ? (
              <Badge tone="success" size="sm" className="w-fit">
                Akses Trainer aktif
              </Badge>
            ) : (
              <TrainerRequestCard
                organizationName={membership.organization.name}
                roleLabel={role}
                request={request}
              />
            )}
            <p className="text-caption text-muted-foreground">
              Satu akun hanya dapat berada di satu organisasi. Peran diatur oleh
              Admin Organisasi.
            </p>
          </section>

          <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
            <h2 className="text-h3 text-foreground">Koneksi akun</h2>
            {hasPassword && (
              <div className="flex items-center gap-3 rounded-xl border border-primary-200 bg-primary-50 p-3">
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card text-label">
                  <MailIcon aria-hidden="true" className="size-4" />
                </span>
                <div className="flex min-w-0 flex-1 flex-col">
                  <span className="text-small-strong text-foreground">
                    Email &amp; Kata Sandi
                  </span>
                  <span className="truncate text-caption text-muted-foreground">
                    {user.email}
                  </span>
                </div>
                <Badge tone="success" size="sm">
                  <CircleCheckIcon aria-hidden="true" />
                  Aktif
                </Badge>
              </div>
            )}
            <div className="flex items-center gap-3 rounded-xl border border-border p-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-border bg-card">
                <GoogleLogo />
              </span>
              <div className="flex min-w-0 flex-1 flex-col">
                <span className="text-small-strong text-foreground">
                  Google
                </span>
                <span className="truncate text-caption text-muted-foreground">
                  {google ? user.email : "Belum terhubung"}
                </span>
              </div>
              {google && (
                <Badge tone="success" size="sm">
                  <CircleCheckIcon aria-hidden="true" />
                  Terhubung
                </Badge>
              )}
            </div>
            <dl className="flex flex-col gap-2 pt-1 text-small">
              <div className="flex justify-between gap-2">
                <dt className="text-label">Bergabung sejak</dt>
                <dd className="text-small-strong">
                  {formatDate(detail.createdAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-label">Terakhir diperbarui</dt>
                <dd
                  className={
                    saved
                      ? "text-small-strong text-success-600"
                      : "text-small-strong"
                  }
                >
                  {saved ? "Baru saja" : formatDate(detail.updatedAt)}
                </dd>
              </div>
            </dl>
          </section>

          {hasPassword && (
            <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
              <h2 className="text-h3 text-foreground">Keamanan kata sandi</h2>
              <p className="text-small text-muted-foreground">
                Akun terdaftar secara manual. Anda dapat mengganti kata sandi
                secara berkala untuk menjaga keamanan.
              </p>
              {credential?.updatedAt && (
                <div className="flex justify-between gap-2 rounded-lg bg-muted px-3 py-2 text-small">
                  <span className="text-label">Kata sandi diubah</span>
                  <span className="text-small-strong">
                    {formatDate(credential.updatedAt)}
                  </span>
                </div>
              )}
              <ChangePasswordDialog placement="card" />
            </section>
          )}

          <section className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-5">
            <h2 className="text-h3 text-foreground">
              Tampilan di acara &amp; umpan balik
            </h2>
            <div className="flex items-center gap-3 rounded-xl border border-border bg-muted/40 p-3.5">
              <Avatar className="size-10 shrink-0">
                {avatarUrl && <AvatarImage src={avatarUrl} alt={user.name} />}
                <AvatarFallback className="bg-primary-500 text-small-strong text-inverse">
                  {initialsOf(user.name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex min-w-0 flex-col">
                <span className="truncate text-small-strong text-foreground">
                  {user.name}
                </span>
                <span className="text-caption text-muted-foreground">
                  {role} · Umpan balik penilaian
                </span>
              </div>
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
