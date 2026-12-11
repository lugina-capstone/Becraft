import type { Metadata } from "next";

import {
  hrefWith,
  PAGE_SIZE,
  pageOf,
  param,
  type SearchParams,
} from "@/app/(app)/_components/href";
import { LinkTabs } from "@/app/(app)/_components/link-tabs";
import { SearchParamInput } from "@/app/(app)/_components/list-controls";
import { ListFooter } from "@/app/(app)/_components/list-footer";
import { SectionCard } from "@/app/(app)/_components/section-card";
import { PurgeButton } from "@/app/(app)/organisasi/_components/purge-button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { FilterBar } from "@/components/ui/filter-bar";
import { PageHeader } from "@/components/ui/page-header";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Prisma } from "@/generated/prisma/client";
import { db } from "@/lib/db";
import { formatNumber } from "@/lib/format";
import { materialLevelLabels } from "@/lib/material-rules";
import { requireOrganizationAdmin } from "@/lib/organization-access";

export const metadata: Metadata = { title: "Materi organisasi" };

const PATH = "/organisasi/materi";

const TABS: {
  value: string;
  label: string;
  where: Prisma.MaterialWhereInput;
}[] = [
  {
    value: "semua",
    label: "Semua",
    where: { status: { in: ["PUBLISHED", "ARCHIVED"] } },
  },
  { value: "terbit", label: "Terbit", where: { status: "PUBLISHED" } },
  { value: "diarsipkan", label: "Diarsipkan", where: { status: "ARCHIVED" } },
];

export default async function OrganizationMaterialsPage({
  searchParams,
}: PageProps<"/organisasi/materi">) {
  const { user, organizationId } =
    await requireOrganizationAdmin("member:manage");
  const params = (await searchParams) as SearchParams;
  const tab = TABS.find((t) => t.value === param(params, "tab")) ?? TABS[0]!;
  const q = param(params, "q");
  const page = pageOf(params);

  const base: Prisma.MaterialWhereInput = {
    organizationId,
    ...(q ? { title: { contains: q, mode: "insensitive" } } : {}),
  };
  const where: Prisma.MaterialWhereInput = { AND: [base, tab.where] };

  const [organization, counts, materials, total] = await Promise.all([
    db.organization.findUniqueOrThrow({
      where: { id: organizationId },
      select: { name: true },
    }),
    Promise.all(
      TABS.map((t) => db.material.count({ where: { AND: [base, t.where] } })),
    ),
    db.material.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      select: {
        id: true,
        title: true,
        status: true,
        level: true,
        trainerId: true,
        trainer: { select: { name: true } },
        category: { select: { name: true } },
        _count: { select: { enrollments: true } },
      },
    }),
    db.material.count({ where }),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <PageHeader
        title="Materi organisasi"
        description={`Semua materi yang diterbitkan atas nama ${organization.name}.`}
      />
      <SectionCard
        title="Daftar materi"
        description="Materi draf hanya terlihat oleh pembuatnya."
      >
        <FilterBar
          className="px-4 pb-4 sm:px-5"
          search={
            <SearchParamInput
              label="Cari materi"
              placeholder="Cari judul materi…"
            />
          }
        />
        <LinkTabs
          label="Status materi"
          active={tab.value}
          tabs={TABS.map((t, i) => ({
            value: t.value,
            label: t.label,
            count: counts[i],
            href: hrefWith(PATH, params, {
              tab: t.value === "semua" ? null : t.value,
              page: null,
            }),
          }))}
        />
        {materials.length === 0 ? (
          <EmptyState
            title="Belum ada materi"
            description="Materi yang diterbitkan anggota organisasi akan tampil di sini."
            className="border-0"
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Materi</TableHead>
                <TableHead>Pengajar</TableHead>
                <TableHead>Peserta</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Tindakan</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {materials.map((material) => (
                <TableRow key={material.id}>
                  <TableCell>
                    <div className="flex min-w-56 flex-col">
                      <span className="text-body-strong">{material.title}</span>
                      <span className="text-small text-muted-foreground">
                        {material.category.name} ·{" "}
                        {materialLevelLabels[material.level]}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-body-medium">
                    <span className="block min-w-44">
                      {material.trainer.name}
                      {material.trainerId === user.id && " (Anda)"}
                    </span>
                  </TableCell>
                  <TableCell className="text-body-strong">
                    {formatNumber(material._count.enrollments)}
                  </TableCell>
                  <TableCell>
                    <Badge
                      tone={
                        material.status === "ARCHIVED" ? "neutral" : "success"
                      }
                    >
                      {material.status === "ARCHIVED" ? "Diarsipkan" : "Terbit"}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    <div className="flex justify-end">
                      <PurgeButton
                        kind="material"
                        id={material.id}
                        title={material.title}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
        <ListFooter
          page={page}
          pageSize={PAGE_SIZE}
          total={total}
          noun="materi"
          hrefFor={(p) => hrefWith(PATH, params, { page: p })}
          alwaysShowPagination
        />
      </SectionCard>
    </div>
  );
}
