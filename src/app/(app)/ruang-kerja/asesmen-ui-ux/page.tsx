import type { Metadata } from "next";

import { db } from "@/lib/db";
import { requirePermission } from "@/lib/session";

import {
  UiUxAssessmentDashboard,
  type UiUxEventOption,
} from "./_components/ui-ux-dashboard";

export const metadata: Metadata = { title: "Dashboard Assessment UI/UX" };

export default async function UiUxAssessmentPage() {
  const user = await requirePermission("assessment:manage");

  let events: UiUxEventOption[] = [];
  if (user.isAdministrator || user.membership?.organization.id) {
    const rows = await db.event.findMany({
      where: {
        fieldId: "field_uiux",
        status: "PUBLISHED",
        ...(user.isAdministrator
          ? {}
          : {
              organizationId: user.membership!.organization.id,
              ...(user.isOrganizationAdmin ? {} : { creatorId: user.id }),
            }),
      },
      orderBy: [{ publishedAt: "desc" }, { createdAt: "desc" }],
      select: {
        id: true,
        title: true,
        organization: { select: { name: true } },
      },
    });

    events = rows.map((row) => ({
      id: row.id,
      title: row.title,
      organizationName: row.organization.name,
    }));
  }

  return <UiUxAssessmentDashboard events={events} />;
}
