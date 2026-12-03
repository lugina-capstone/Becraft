import type { Metadata } from "next";

import { requirePermission } from "@/lib/session";

import { UkkDashboard } from "./_components/ukk-dashboard";

export const metadata: Metadata = { title: "Tren Ujian Kompetensi (UKK)" };

export default async function UkkPage() {
  await requirePermission("assessment:manage");

  return <UkkDashboard />;
}
