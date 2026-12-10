import type { Metadata } from "next";

import { requirePermission } from "@/lib/session";

import { TechnostressDashboard } from "./_components/technostress-dashboard";

export const metadata: Metadata = { title: "Technostress Siswa" };

export default async function TechnostressPage() {
  await requirePermission("assessment:manage");

  return <TechnostressDashboard />;
}
