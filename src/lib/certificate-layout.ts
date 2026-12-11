import { z } from "zod";

export const MAX_CERTIFICATE_TEMPLATE_SIZE = 5 * 1024 * 1024;

export const CERTIFICATE_TEMPLATE_MIME_TYPES = [
  "application/pdf",
  "image/png",
  "image/jpeg",
] as const;

export type CertificateTemplateMimeType =
  (typeof CERTIFICATE_TEMPLATE_MIME_TYPES)[number];

export const CERTIFICATE_FIELD_KEYS = [
  "recipientName",
  "role",
  "eventTitle",
  "issuedDate",
  "finalScore",
] as const;

export type CertificateFieldKey = (typeof CERTIFICATE_FIELD_KEYS)[number];
export type CertificateTextAlign = "left" | "center" | "right";

export interface CertificateFieldPlacement {
  x: number;
  y: number;
  fontSize: number;
  align: CertificateTextAlign;
  color: string;
}

/** Posisi gambar tanda tangan: titik tengah (persen 0–100) dan lebar (persen lebar halaman). */
export interface CertificateSignaturePlacement {
  x: number;
  y: number;
  width: number;
}

export type CertificateLayoutConfig = Record<
  CertificateFieldKey,
  CertificateFieldPlacement
> & {
  /** `false` menyembunyikan bidang "Nilai akhir" dari sertifikat. */
  showFinalScore: boolean;
  /** `true` mencetak sebutan penerima ("Peserta", "Finalis", dst.); tata letak lama tidak memilikinya. */
  showRole: boolean;
  /** Posisi tanda tangan penanda tangan pertama, kedua, dan ketiga. */
  signature: CertificateSignaturePlacement;
  signature2: CertificateSignaturePlacement;
  signature3: CertificateSignaturePlacement;
};

export const MAX_CERTIFICATE_SIGNERS = 3;

/** Kunci posisi tanda tangan di tata letak templat kustom, urut penanda tangan. */
export const CERTIFICATE_SIGNATURE_KEYS = [
  "signature",
  "signature2",
  "signature3",
] as const;

export type CertificateSignatureKey =
  (typeof CERTIFICATE_SIGNATURE_KEYS)[number];

/** Jabatan yang dicetak bila penanda tangan tidak mengisinya. */
export const DEFAULT_CERTIFICATE_SIGNER_TITLE = "Penanggung jawab";

/**
 * Susunan penanda tangan pada templat Telkom University (satuan pt, halaman A4 lanskap):
 * `offsets` jarak titik tengah tiap kolom dari tengah halaman, `box` kotak gambar tanda tangan,
 * `lift` kenaikan blok tanggal dan tanda tangan. Dengan 2–3 orang bloknya naik dan dirapatkan
 * agar nama di kolom kanan tidak menabrak lengkung merah di latar.
 */
export const TELKOM_SIGNER_LAYOUTS = [
  { offsets: [0], column: 320, fontSize: 16, box: [200, 68], lift: 0 },
  { offsets: [-130, 130], column: 190, fontSize: 14, box: [170, 48], lift: 30 },
  {
    offsets: [-152, 0, 152],
    column: 145,
    fontSize: 12,
    box: [135, 46],
    lift: 30,
  },
] as const;

/** Jarak garis dasar nama penanda tangan templat Telkom dari tepi atas halaman (pt). */
export function telkomSignerNameTop(layout: {
  box: readonly [number, number];
  lift: number;
}) {
  return 430 + layout.box[1] + 19 - layout.lift;
}

/** Susunan penanda tangan pada templat bawaan: titik tengah kolom (persen lebar halaman) dan lebar kolom (pt). */
export const CLASSIC_SIGNER_LAYOUTS = [
  { centers: [50], column: 420, nameSize: 14, box: [170, 44] },
  { centers: [32, 68], column: 270, nameSize: 13, box: [160, 44] },
  { centers: [20, 50, 80], column: 220, nameSize: 12, box: [150, 44] },
] as const;

/** Posisi awal tanda tangan pada templat kustom untuk 1, 2, atau 3 penanda tangan. */
export function defaultSignaturePlacements(
  count: number,
): CertificateSignaturePlacement[] {
  const xs =
    count >= 3 ? [25, 50, 75] : count === 2 ? [35, 65, 85] : [50, 25, 75];
  return xs.map((x) => ({ x, y: 70, width: 18 }));
}

export const MAX_CERTIFICATE_SIGNATURE_SIZE = 1024 * 1024;
export const CERTIFICATE_SIGNATURE_MIME_TYPES = [
  "image/png",
  "image/jpeg",
] as const;

/** Batas sisi gambar tanda tangan; PNG didekode penuh saat PDF dibuat, jadi ukurannya dibatasi. */
export const MAX_CERTIFICATE_SIGNATURE_DIMENSION = 2000;

/** `true` bila berkas PNG (dibaca dari 24 byte pertamanya) melebihi batas sisi tanda tangan. */
export function isOversizedSignaturePng(head: Uint8Array) {
  if (head.length < 24) return true;
  const view = new DataView(head.buffer, head.byteOffset, head.byteLength);
  return (
    view.getUint32(16) > MAX_CERTIFICATE_SIGNATURE_DIMENSION ||
    view.getUint32(20) > MAX_CERTIFICATE_SIGNATURE_DIMENSION
  );
}

export function isAllowedSignatureMime(mime: string) {
  return (CERTIFICATE_SIGNATURE_MIME_TYPES as readonly string[]).includes(mime);
}

/** Rasio tinggi terhadap lebar kotak tanda tangan; gambar dimuat utuh di dalamnya. */
export const CERTIFICATE_SIGNATURE_BOX_RATIO = 0.4;

/** Bidang teks yang dicetak pada templat kustom; "Nilai akhir" dilewati bila disembunyikan. */
export function visibleCertificateFields(config: CertificateLayoutConfig) {
  return CERTIFICATE_FIELD_META.filter(
    (field) =>
      (field.key !== "finalScore" || config.showFinalScore) &&
      (field.key !== "role" || config.showRole),
  );
}

export const CERTIFICATE_FIELD_META: readonly {
  key: CertificateFieldKey;
  order: number;
  label: string;
  description: string;
  bold: boolean;
}[] = [
  {
    key: "recipientName",
    order: 1,
    label: "Nama peserta",
    description: "Nama lengkap penerima sertifikat",
    bold: true,
  },
  {
    key: "role",
    order: 2,
    label: "Sebutan penerima",
    description: 'Isi kolom "Sebagai", mis. Peserta atau Finalis',
    bold: true,
  },
  {
    key: "eventTitle",
    order: 3,
    label: "Judul acara",
    description: "Nama acara yang diselesaikan",
    bold: true,
  },
  {
    key: "issuedDate",
    order: 4,
    label: "Tanggal terbit",
    description: "Tanggal sertifikat terbit otomatis",
    bold: false,
  },
  {
    key: "finalScore",
    order: 5,
    label: "Nilai akhir",
    description: "Skor akhir pencapaian peserta",
    bold: false,
  },
];

export const CERTIFICATE_COLOR_SWATCHES = [
  { hex: "#1D4ED8", label: "Biru utama" },
  { hex: "#0F172A", label: "Gelap" },
  { hex: "#334155", label: "Abu gelap" },
  { hex: "#047857", label: "Hijau" },
  { hex: "#B45309", label: "Emas gelap" },
  { hex: "#FFFFFF", label: "Putih" },
] as const;

/** Tata letak bawaan pemetaan bidang pada templat A4 lanskap (persen 0–100). */
export const DEFAULT_CERTIFICATE_LAYOUT: CertificateLayoutConfig = {
  recipientName: {
    x: 50,
    y: 42,
    fontSize: 24,
    align: "center",
    color: "#1D4ED8",
  },
  role: {
    x: 50,
    y: 49,
    fontSize: 14,
    align: "center",
    color: "#334155",
  },
  eventTitle: {
    x: 50,
    y: 56,
    fontSize: 16,
    align: "center",
    color: "#0F172A",
  },
  issuedDate: {
    x: 26,
    y: 79,
    fontSize: 12,
    align: "center",
    color: "#334155",
  },
  finalScore: {
    x: 74,
    y: 79,
    fontSize: 12,
    align: "center",
    color: "#334155",
  },
  showFinalScore: true,
  showRole: true,
  signature: { x: 50, y: 70, width: 18 },
  signature2: { x: 25, y: 70, width: 18 },
  signature3: { x: 75, y: 70, width: 18 },
};

const HEX_COLOR_RE = /^#[0-9A-Fa-f]{6}$/;

export const certificateFieldPlacementSchema = z.object({
  x: z.coerce.number().min(5).max(95),
  y: z.coerce.number().min(5).max(95),
  fontSize: z.coerce.number().int().min(10).max(48),
  align: z.enum(["left", "center", "right"]),
  color: z
    .string()
    .trim()
    .regex(HEX_COLOR_RE, { error: "Warna teks harus format heksadesimal" })
    .transform((v) => v.toUpperCase()),
});

export const certificateSignaturePlacementSchema = z.object({
  x: z.coerce.number().min(5).max(95),
  y: z.coerce.number().min(5).max(95),
  width: z.coerce.number().int().min(8).max(40),
});

export const certificateLayoutConfigSchema = z.object({
  recipientName: certificateFieldPlacementSchema,
  role: certificateFieldPlacementSchema.default({
    ...DEFAULT_CERTIFICATE_LAYOUT.role,
  }),
  eventTitle: certificateFieldPlacementSchema,
  issuedDate: certificateFieldPlacementSchema,
  finalScore: certificateFieldPlacementSchema,
  showFinalScore: z.boolean().default(true),
  showRole: z.boolean().default(false),
  signature: certificateSignaturePlacementSchema.default({
    ...DEFAULT_CERTIFICATE_LAYOUT.signature,
  }),
  signature2: certificateSignaturePlacementSchema.default({
    ...DEFAULT_CERTIFICATE_LAYOUT.signature2,
  }),
  signature3: certificateSignaturePlacementSchema.default({
    ...DEFAULT_CERTIFICATE_LAYOUT.signature3,
  }),
});

/** Membaca JSON tata letak templat kustom dengan fallback aman ke nilai bawaan. */
export function parseCertificateLayoutConfig(
  raw: unknown,
): CertificateLayoutConfig {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return structuredClone(DEFAULT_CERTIFICATE_LAYOUT);
  }
  const record = raw as Record<string, unknown>;
  const result = {} as CertificateLayoutConfig;
  for (const key of CERTIFICATE_FIELD_KEYS) {
    const parsed = certificateFieldPlacementSchema.safeParse(record[key]);
    result[key] = parsed.success
      ? parsed.data
      : { ...DEFAULT_CERTIFICATE_LAYOUT[key] };
  }
  result.showFinalScore = record.showFinalScore !== false;
  result.showRole = record.showRole === true;
  for (const key of CERTIFICATE_SIGNATURE_KEYS) {
    const signature = certificateSignaturePlacementSchema.safeParse(
      record[key],
    );
    result[key] = signature.success
      ? signature.data
      : { ...DEFAULT_CERTIFICATE_LAYOUT[key] };
  }
  return result;
}

/** Konversi warna heksadesimal #RRGGBB menjadi rasio RGB 0–1 untuk pdf-lib. */
export function hexToRgbRatio(hex: string): {
  r: number;
  g: number;
  b: number;
} {
  const safe = HEX_COLOR_RE.test(hex) ? hex : "#0F172A";
  return {
    r: Number.parseInt(safe.slice(1, 3), 16) / 255,
    g: Number.parseInt(safe.slice(3, 5), 16) / 255,
    b: Number.parseInt(safe.slice(5, 7), 16) / 255,
  };
}

export function isAllowedCertificateMime(
  mime: string,
): mime is CertificateTemplateMimeType {
  return (CERTIFICATE_TEMPLATE_MIME_TYPES as readonly string[]).includes(mime);
}

/** Membatasi angka koordinat/ukuran dalam rentang yang valid. */
export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.round(Math.min(95, Math.max(5, value)));
}

export function clampSignatureWidth(value: number): number {
  if (!Number.isFinite(value))
    return DEFAULT_CERTIFICATE_LAYOUT.signature.width;
  return Math.round(Math.min(40, Math.max(8, value)));
}

export function clampFontSize(value: number): number {
  if (!Number.isFinite(value)) return 14;
  return Math.round(Math.min(48, Math.max(10, value)));
}

/** Sebutan penerima sertifikat bila pembuat acara tidak mengisinya. */
export const DEFAULT_CERTIFICATE_ROLE = "Peserta";
