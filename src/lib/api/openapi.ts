import { createDocument } from "zod-openapi";

import { errorResponseSchema, healthResponseSchema } from "@/lib/api/schemas";
import {
  uiUxOpenApiQuery,
  uiUxResponseSchema,
  uiUxRubricResponseSchema,
} from "@/lib/api/ui-ux-schema";

const error = (description: string) => ({
  description,
  content: { "application/json": { schema: errorResponseSchema } },
});

const uiUxExample = {
  status: "draft",
  data: [
    {
      participantRef: "p_abcdefghijklmnop",
      eventId: "event_fixture",
      eventName: "Lokakarya Wireframe",
      assignmentId: "task_fixture",
      assignmentName: "Rancangan awal",
      score: 80,
      kkm: null,
      assignedAt: null,
    },
  ],
  pagination: { nextCursor: null },
};

const uiUxErrors = {
  "400": error("Kueri atau cursor tidak valid"),
  "401": error("API key tidak ada, tidak valid, atau dicabut"),
  "403": error("API key tidak memiliki scope"),
  "404": error("Acara tidak ada atau tidak tersedia untuk API client"),
  "429": error("Rate limit terlampaui; lihat header Retry-After"),
  "500": error("Kesalahan server"),
};

/** Dokumentasi /api/v1 untuk tim FOMO dan COMMIT. Daftarkan setiap endpoint baru di sini. */
export const openApiDocument = createDocument({
  openapi: "3.1.0",
  info: {
    title: "Becraft API",
    version: "1.0.0",
    description:
      "API integrasi untuk FOMO dan COMMIT. Semua endpoint memakai header `Authorization: Bearer <API key>` dan dibatasi per API key per menit (lihat header `X-RateLimit-*`).",
  },
  servers: [{ url: "/api/v1" }],
  security: [{ apiKey: [] }],
  components: {
    securitySchemes: {
      apiKey: { type: "http", scheme: "bearer", description: "API key bu_..." },
    },
  },
  paths: {
    "/assessments/ui-ux": {
      get: {
        summary: "Asesmen UI/UX (draft development)",
        description:
          "Usulan pengelompokan menurut `eventId` dan `participantRef`, menunggu konfirmasi COMMIT. Scope: `assessments:ui-ux:read`, ditambah grant client, organisasi, event, dan roster. Tidak mengembalikan data di production. Tidak mengekspor profil peserta atau kelas. Hanya submission terbaru yang sudah dinilai. KKM event nullable; tanggal pemberian tugas belum tercatat. Cursor tidak menjamin snapshot antarhalaman.",
        requestParams: { query: uiUxOpenApiQuery },
        responses: {
          "200": {
            description: "Halaman hasil draft",
            content: {
              "application/json": {
                schema: uiUxResponseSchema,
                example: uiUxExample,
              },
            },
          },
          ...uiUxErrors,
        },
      },
    },
    "/assessments/ui-ux/rubric": {
      get: {
        summary: "Skor per kriteria rubrik UI/UX (draft development)",
        description:
          "Baris penilaian yang sama dengan endpoint nilai total, ditambah skor 1–5 per kriteria dari penilaian resmi. `criteria: []` berarti tidak ada rincian yang tersimpan. Scope: `assessments:ui-ux:read`, dengan grant client, organisasi, event, dan roster yang sama. Tidak mengembalikan data di production. Cursor hanya berlaku pada endpoint yang menerbitkannya.",
        requestParams: { query: uiUxOpenApiQuery },
        responses: {
          "200": {
            description: "Halaman hasil draft dengan rincian rubrik",
            content: {
              "application/json": {
                schema: uiUxRubricResponseSchema,
                example: {
                  ...uiUxExample,
                  data: uiUxExample.data.map((row) => ({
                    ...row,
                    criteria: [
                      {
                        criterionId: "criterion_layout",
                        criterionName: "Tata letak",
                        order: 1,
                        score: 3,
                        maxScore: 5,
                      },
                      {
                        criterionId: "criterion_navigation",
                        criterionName: "Navigasi",
                        order: 2,
                        score: 5,
                        maxScore: 5,
                      },
                    ],
                  })),
                },
              },
            },
          },
          ...uiUxErrors,
        },
      },
    },
    "/health": {
      get: {
        summary: "Cek koneksi dan API key",
        description: "Scope: `health:read`.",
        responses: {
          "200": {
            description: "API key valid",
            content: { "application/json": { schema: healthResponseSchema } },
          },
          "401": error("API key tidak ada atau tidak valid"),
          "403": error("API key tidak memiliki scope"),
          "429": error("Rate limit terlampaui; lihat header Retry-After"),
        },
      },
    },
  },
});
