import "server-only";

import {
  DEFAULT_CERTIFICATE_LAYOUT,
  MAX_CERTIFICATE_SIGNERS,
  parseCertificateLayoutConfig,
  type CertificateLayoutConfig,
} from "@/lib/certificate-layout";
import { DEFAULT_CERTIFICATE_ROLE } from "@/lib/certificate-layout";
import { db } from "@/lib/db";
import { publishIssues } from "@/lib/event-publish";
import { logoUrlOf } from "@/lib/organization-access";
import {
  subjectFieldOptions,
  type SubjectFieldOption,
} from "@/lib/subject-fields";

export type WizardOption = { id: string; name: string };

export type WizardRubric = {
  id: string;
  title: string;
  description: string | null;
  fieldId: string;
  fieldName: string;
  version: number;
  criteria: {
    name: string;
    description: string | null;
    levels: [string, string, string, string, string];
  }[];
};

export type WizardMilestone = {
  id?: string;
  title: string;
  instructions: string;
  formats: ("PDF" | "IMAGE" | "TEXT" | "LINK")[];
  dueAt: string;
  rubricId: string | null;
  surveyEnabled: boolean;
  attachments: { id: string; name: string; size: number }[];
};

export type WizardData = {
  eventId: string | null;
  draftStep: number;
  creatorName: string;
  creatorRole: string;
  organization: { name: string; logoUrl: string | null; type: string };
  info: {
    title: string;
    fieldId: string;
    description: string;
    guidelines: string;
    startsAt: string;
    endsAt: string;
    participantType: "INDIVIDUAL" | "TEAM";
    maxTeamMembers: number | null;
    materialIds: string[];
  };
  milestones: WizardMilestone[];
  certificate: {
    kkm: number;
    certificateEnabled: boolean;
    certificateMode: "details" | "template";
    certificateTemplateId: string | null;
    certificateTitle: string;
    certificateIssuer: string;
    /** 1–3 penanda tangan, urut dari kiri ke kanan. */
    certificateSigners: {
      name: string;
      title: string;
      signatureFile: { id: string; name: string; size: number } | null;
    }[];
    certificateRole: string;
    customTemplateFile: {
      id: string;
      name: string;
      size: number;
      contentType: string;
    } | null;
    customTemplateLayout: CertificateLayoutConfig;
  };
  fields: SubjectFieldOption[];
  materials: (WizardOption & {
    level: string;
    category: string;
    author: string;
  })[];
  rubrics: WizardRubric[];
  templates: (WizardOption & { layout: string })[];
  issues: string[];
};

/** Nilai `datetime-local` (WIB) dari Date. */
export function toLocalInput(date: Date | null) {
  if (!date) return "";
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  return wib.toISOString().slice(0, 16);
}

export async function loadWizard(input: {
  organizationId: string;
  userId: string;
  userName: string;
  roleLabel: string;
  eventId: string | null;
}): Promise<WizardData | null> {
  const { organizationId } = input;
  const [organization, fields, materials, rubrics, templates, event] =
    await Promise.all([
      db.organization.findUniqueOrThrow({
        where: { id: organizationId },
        select: {
          name: true,
          type: true,
          logo: { select: { key: true, name: true, contentType: true } },
        },
      }),
      subjectFieldOptions(organizationId),
      db.material.findMany({
        where: { organizationId, status: "PUBLISHED" },
        orderBy: { title: "asc" },
        select: {
          id: true,
          title: true,
          level: true,
          category: { select: { name: true } },
          trainer: { select: { name: true } },
        },
      }),
      db.rubric.findMany({
        where: { organizationId, archivedAt: null },
        orderBy: { updatedAt: "desc" },
        include: {
          field: { select: { name: true } },
          criteria: { orderBy: { order: "asc" } },
        },
      }),
      db.certificateTemplate.findMany({
        where: {
          layout: { not: "custom" },
          OR: [{ organizationId }, { organizationId: null }],
        },
        orderBy: { name: "asc" },
        select: { id: true, name: true, layout: true },
      }),
      input.eventId
        ? db.event.findFirst({
            where: {
              id: input.eventId,
              organizationId,
              creatorId: input.userId,
              status: "DRAFT",
            },
            include: {
              certificateTemplate: {
                select: {
                  id: true,
                  layout: true,
                  fileId: true,
                  layoutConfig: true,
                  file: {
                    select: {
                      id: true,
                      name: true,
                      size: true,
                      contentType: true,
                    },
                  },
                },
              },
              certificateSigners: {
                orderBy: { position: "asc" },
                take: MAX_CERTIFICATE_SIGNERS,
                select: {
                  name: true,
                  title: true,
                  signatureFile: {
                    select: { id: true, name: true, size: true },
                  },
                },
              },
              materials: {
                where: { material: { status: "PUBLISHED" } },
                select: { materialId: true },
              },
              milestones: {
                orderBy: { order: "asc" },
                include: {
                  attachments: {
                    include: {
                      file: { select: { id: true, name: true, size: true } },
                    },
                  },
                },
              },
            },
          })
        : null,
    ]);
  if (input.eventId && !event) return null;

  const isCustomTemplate =
    event?.certificateTemplate?.layout === "custom" &&
    Boolean(event.certificateTemplate.file);

  // Templat bermerek (mis. Telkom University) tidak pernah menjadi pilihan awal; harus dipilih sendiri.
  const defaultTemplateId =
    templates.find((t) => t.layout !== "telkom")?.id ?? null;

  return {
    eventId: event?.id ?? null,
    draftStep: event?.draftStep ?? 1,
    creatorName: input.userName,
    creatorRole: input.roleLabel,
    organization: {
      name: organization.name,
      type: organization.type,
      logoUrl: await logoUrlOf(organization.logo),
    },
    info: {
      title: event?.title ?? "",
      fieldId: event?.fieldId ?? "",
      description: event?.description ?? "",
      guidelines: event?.guidelines ?? "",
      startsAt: toLocalInput(event?.startsAt ?? null),
      endsAt: toLocalInput(event?.endsAt ?? null),
      participantType: event?.participantType ?? "INDIVIDUAL",
      maxTeamMembers: event?.maxTeamMembers ?? null,
      materialIds: event?.materials.map((m) => m.materialId) ?? [],
    },
    milestones:
      event?.milestones.map((m) => ({
        id: m.id,
        title: m.title,
        instructions: m.instructions ?? "",
        formats: m.formats,
        dueAt: toLocalInput(m.dueAt),
        rubricId: m.rubricId,
        surveyEnabled: m.surveyEnabled,
        attachments: m.attachments.map((a) => a.file),
      })) ?? [],
    certificate: {
      kkm: event?.kkm ?? 75,
      certificateEnabled:
        event && event.draftStep >= 5 ? event.certificateEnabled : true,
      certificateMode: isCustomTemplate ? "template" : "details",
      certificateTemplateId: isCustomTemplate
        ? defaultTemplateId
        : (event?.certificateTemplateId ?? defaultTemplateId),
      certificateTitle: event?.certificateTitle ?? "Sertifikat Penyelesaian",
      certificateIssuer: event?.certificateIssuer ?? organization.name,
      certificateSigners: event?.certificateSigners.length
        ? event.certificateSigners.map((signer) => ({
            name: signer.name,
            title: signer.title ?? "",
            signatureFile: signer.signatureFile,
          }))
        : [{ name: input.userName, title: "", signatureFile: null }],
      certificateRole: event?.certificateRole ?? DEFAULT_CERTIFICATE_ROLE,
      customTemplateFile: isCustomTemplate
        ? event!.certificateTemplate!.file!
        : null,
      customTemplateLayout: isCustomTemplate
        ? parseCertificateLayoutConfig(event!.certificateTemplate!.layoutConfig)
        : structuredClone(DEFAULT_CERTIFICATE_LAYOUT),
    },
    fields,
    materials: materials.map((m) => ({
      id: m.id,
      name: m.title,
      level: m.level,
      category: m.category.name,
      author: m.trainer.name,
    })),
    rubrics: rubrics.map((r) => ({
      id: r.id,
      title: r.title,
      description: r.description,
      fieldId: r.fieldId,
      fieldName: r.field.name,
      version: r.version,
      criteria: r.criteria.map((c) => ({
        name: c.name,
        description: c.description,
        levels: [c.level1, c.level2, c.level3, c.level4, c.level5],
      })),
    })),
    templates: templates.map(({ id, name, layout }) => ({ id, name, layout })),
    issues: event ? await publishIssues(event.id) : [],
  };
}
