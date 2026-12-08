import type { Metadata } from "next";

import { requirePermission } from "@/lib/session";

import { UiUxAssessmentDashboard } from "./_components/ui-ux-dashboard";

export const metadata: Metadata = { title: "Dashboard Assessment UI/UX" };

export default async function UiUxAssessmentPage() {
  await requirePermission("assessment:manage");

  return <UiUxAssessmentDashboard />;
}
