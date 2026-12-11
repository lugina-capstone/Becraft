import { afterEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ readObjectBytes: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/storage", () => ({ readObjectBytes: mocks.readObjectBytes }));

import type { CertificateData } from "@/lib/certificate";
import { PDFDocument, PDFName, type PDFDict } from "pdf-lib";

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
  signers: [
    { name: "Bu Sari", title: "Penanggung jawab", signature: null },
  ] as CertificateData["signers"],
  role: "Peserta",
  layout: "custom",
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

const signersOf = (count: number, signed = false) =>
  [
    { name: "Dr. Ahmad Fauzi, S.T., M.T.", title: "Dekan" },
    { name: "Berlian Maharani, S.Kom., M.Kom.", title: "Ketua Pelaksana" },
    { name: "Prof. Dr. Siti Nurhaliza Rahmawati", title: "Wakil Rektor" },
  ]
    .slice(0, count)
    .map((signer, index) => ({
      ...signer,
      signature: signed
        ? { ...signature, fileKey: `files/guru-1/ttd-${index + 1}.png` }
        : null,
    }));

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

      const signed = await renderCertificatePdf({
        ...base,
        signers: signersOf(1, true),
      });

      expect(mocks.readObjectBytes).toHaveBeenCalledWith(
        "files/guru-1/ttd-1.png",
      );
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
      signers: signersOf(1, true),
    });

    expect(pdf.length).toBeGreaterThan(0);
    expect(logged.mock.calls[0]!.join(" ")).toContain("Tanda tangan");
  });

  it.each([
    ["classic", 1],
    ["classic", 2],
    ["classic", 3],
    ["telkom", 1],
    ["telkom", 2],
    ["telkom", 3],
    ["custom", 2],
    ["custom", 3],
  ])(
    "templat %s menanamkan tanda tangan tiap dari %i penanda tangan",
    async (layout, count) => {
      // Templat kustom: latar berupa PNG, sisanya gambar tanda tangan.
      mocks.readObjectBytes.mockResolvedValue(PNG);
      const custom = layout === "custom";

      const pdf = await renderCertificatePdf({
        ...data,
        layout,
        customTemplate: custom
          ? { ...data.customTemplate, contentType: "image/png" }
          : null,
        signers: signersOf(count, true),
      });

      for (let index = 1; index <= count; index += 1) {
        expect(mocks.readObjectBytes).toHaveBeenCalledWith(
          `files/guru-1/ttd-${index}.png`,
        );
      }
      const page = (await PDFDocument.load(pdf)).getPage(0);
      const images = page.node.Resources()?.lookup(PDFName.of("XObject"));
      expect((images as PDFDict).keys()).toHaveLength(
        count + (layout === "classic" ? 0 : 1),
      );
    },
  );

  it("mencetak nama dan jabatan tiap penanda tangan tanpa gambar", async () => {
    for (const layout of ["classic", "telkom"]) {
      const sizes = [];
      for (const count of [1, 2, 3]) {
        const pdf = await renderCertificatePdf({
          ...data,
          layout,
          customTemplate: null,
          signers: signersOf(count),
        });
        sizes.push(pdf.length);
      }
      expect(sizes[1]).toBeGreaterThan(sizes[0]!);
      expect(sizes[2]).toBeGreaterThan(sizes[1]!);
    }
    expect(mocks.readObjectBytes).not.toHaveBeenCalled();
  });
});
