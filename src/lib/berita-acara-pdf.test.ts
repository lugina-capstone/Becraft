import { describe, expect, it } from "vitest";

import {
  beritaAcaraNumber,
  renderBeritaAcaraPdf,
} from "@/lib/berita-acara-pdf";

describe("beritaAcaraNumber", () => {
  it("memakai kode acara serta bulan dan tahun pelaksanaan dalam WIB", () => {
    // 31 Des 2026 18.00 UTC sudah 1 Jan 2027 di WIB.
    expect(
      beritaAcaraNumber(
        "cmi4x8t2p0003k3f9qz",
        new Date("2026-12-31T18:00:00Z"),
      ),
    ).toBe("K3F9QZ/BA/I/2027");
  });
});

describe("renderBeritaAcaraPdf", () => {
  it("menambah halaman saat daftar peserta panjang", async () => {
    const base = {
      number: "K3F9QZ/BA/XII/2026",
      eventTitle: "Pelatihan Portofolio",
      organizationName: "SMK Lugina",
      creatorName: "Bu Sari",
      creatorRole: "Trainer",
      startsAt: new Date("2026-12-12T01:00:00Z"),
      endsAt: new Date("2026-12-12T09:00:00Z"),
      generatedAt: new Date("2026-12-12T10:00:00Z"),
    };
    const { PDFDocument } = await import("pdf-lib");
    const pages = async (count: number) =>
      (
        await PDFDocument.load(
          await renderBeritaAcaraPdf({
            ...base,
            participants: Array.from({ length: count }, (_, i) => ({
              name: `Peserta ${i + 1}`,
              team: null,
            })),
          }),
        )
      ).getPageCount();

    expect(await pages(0)).toBe(1);
    expect(await pages(80)).toBeGreaterThan(1);
  });
});
