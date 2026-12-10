import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ readObjectBytes: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/storage", () => ({ readObjectBytes: mocks.readObjectBytes }));

import type { CertificateData } from "@/lib/certificate";
import { DEFAULT_CERTIFICATE_LAYOUT } from "@/lib/certificate-layout";
import { renderCertificatePdf } from "@/lib/certificate-pdf";

const data = {
  number: "BCR-2026-ABC123",
  issuedAt: new Date("2026-11-29T08:00:00Z"),
  finalScore: 88,
  recipient: "Aisyah",
  isOwner: true,
  eventId: "ev-1",
  eventTitle: "Desain Kantin",
  kkm: 75,
  milestoneCount: 3,
  title: "Kompetensi Desain",
  issuer: "Becraft",
  signer: "Bu Sari",
  role: "Peserta",
  layout: "custom",
  signature: null as CertificateData["signature"],
  customTemplate: {
    fileId: "file-1",
    fileKey: "files/guru-1/templat.pdf",
    contentType: "application/pdf",
    layoutConfig: DEFAULT_CERTIFICATE_LAYOUT,
  },
} satisfies CertificateData;

// PNG 1×1 piksel.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==",
  "base64",
);
const signature = {
  fileId: "file-ttd",
  fileKey: "files/guru-1/ttd.png",
  contentType: "image/png",
};

afterEach(() => {
  vi.restoreAllMocks();
  mocks.readObjectBytes.mockReset();
});

describe("renderCertificatePdf", () => {
  it("mencatat kegagalan templat kustom lalu memakai templat bawaan", async () => {
    mocks.readObjectBytes.mockRejectedValue(new Error("NoSuchKey"));
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});

    const pdf = await renderCertificatePdf(data);

    expect(pdf.length).toBeGreaterThan(0);
    expect(logged).toHaveBeenCalledTimes(1);
    expect(logged.mock.calls[0]!.join(" ")).toContain("BCR-2026-ABC123");
    expect(logged.mock.calls[0]!.join(" ")).toContain("NoSuchKey");
  });

  it("merender templat bawaan Telkom University", async () => {
    const pdf = await renderCertificatePdf({
      ...data,
      layout: "telkom",
      customTemplate: null,
    });

    // Latar desain ikut tertanam, jadi berkasnya jauh lebih besar dari templat teks biasa.
    expect(pdf.length).toBeGreaterThan(50_000);
  });

  it.each(["classic", "telkom"])(
    "menanamkan tanda tangan pada templat bawaan %s",
    async (layout) => {
      const base = { ...data, layout, customTemplate: null };
      const plain = await renderCertificatePdf(base);
      mocks.readObjectBytes.mockResolvedValue(PNG);

      const signed = await renderCertificatePdf({ ...base, signature });

      expect(mocks.readObjectBytes).toHaveBeenCalledWith(signature.fileKey);
      expect(signed.length).toBeGreaterThan(plain.length);
    },
  );

  it("tetap menerbitkan PDF saat berkas tanda tangan gagal dibaca", async () => {
    mocks.readObjectBytes.mockRejectedValue(new Error("NoSuchKey"));
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});

    const pdf = await renderCertificatePdf({
      ...data,
      layout: "classic",
      customTemplate: null,
      signature,
    });

    expect(pdf.length).toBeGreaterThan(0);
    expect(logged.mock.calls[0]!.join(" ")).toContain("Tanda tangan");
  });
});
