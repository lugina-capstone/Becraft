import { describe, expect, it } from "vitest";

import {
  clampFontSize,
  clampPercent,
  DEFAULT_CERTIFICATE_LAYOUT,
  hexToRgbRatio,
  defaultSignaturePlacements,
  parseCertificateLayoutConfig,
  visibleCertificateFields,
} from "@/lib/certificate-layout";
import { certificateSchema } from "@/lib/validations/event";

describe("certificate-layout", () => {
  it("mengembalikan tata letak bawaan untuk input kosong atau rusak", () => {
    expect(parseCertificateLayoutConfig(null)).toEqual(
      DEFAULT_CERTIFICATE_LAYOUT,
    );
    expect(parseCertificateLayoutConfig("invalid")).toEqual(
      DEFAULT_CERTIFICATE_LAYOUT,
    );
  });

  it("menggabungkan bidang valid dan fallback untuk bidang tidak valid", () => {
    const parsed = parseCertificateLayoutConfig({
      recipientName: {
        x: 45,
        y: 38,
        fontSize: 28,
        align: "left",
        color: "#047857",
      },
      eventTitle: {
        x: 999,
        y: -10,
        fontSize: 100,
        align: "nope",
        color: "red",
      },
    });
    expect(parsed.recipientName).toEqual({
      x: 45,
      y: 38,
      fontSize: 28,
      align: "left",
      color: "#047857",
    });
    expect(parsed.eventTitle).toEqual(DEFAULT_CERTIFICATE_LAYOUT.eventTitle);
    expect(parsed.issuedDate).toEqual(DEFAULT_CERTIFICATE_LAYOUT.issuedDate);
  });

  it("mengonversi warna hex ke rasio RGB dan membatasi nilai koordinat/font", () => {
    const rgb = hexToRgbRatio("#1D4ED8");
    expect(rgb.r).toBeCloseTo(29 / 255, 4);
    expect(rgb.g).toBeCloseTo(78 / 255, 4);
    expect(rgb.b).toBeCloseTo(216 / 255, 4);
    expect(clampPercent(2)).toBe(5);
    expect(clampPercent(120)).toBe(95);
    expect(clampFontSize(4)).toBe(10);
    expect(clampFontSize(99)).toBe(48);
  });
});

describe("certificateSchema mode details & template", () => {
  it("mewajibkan nama sertifikat & penyelenggara pada mode rincian", () => {
    const bad = certificateSchema.safeParse({
      kkm: 75,
      certificateEnabled: true,
      certificateMode: "details",
      certificateTitle: "",
      certificateIssuer: "",
    });
    expect(bad.success).toBe(false);
  });

  it("mewajibkan customTemplateFileId pada mode unggah templat tanpa memaksa judul", () => {
    const missingFile = certificateSchema.safeParse({
      kkm: 75,
      certificateEnabled: true,
      certificateMode: "template",
      customTemplateFileId: null,
      customTemplateLayout: DEFAULT_CERTIFICATE_LAYOUT,
    });
    expect(missingFile.success).toBe(false);

    const valid = certificateSchema.safeParse({
      kkm: 80,
      certificateEnabled: true,
      certificateMode: "template",
      customTemplateFileId: "file-tpl-1",
      customTemplateLayout: DEFAULT_CERTIFICATE_LAYOUT,
    });
    expect(valid.success).toBe(true);
  });

  it("menampilkan nilai akhir dan memakai posisi tanda tangan bawaan untuk tata letak lama", () => {
    const parsed = parseCertificateLayoutConfig({
      recipientName: DEFAULT_CERTIFICATE_LAYOUT.recipientName,
    });
    expect(parsed.showFinalScore).toBe(true);
    expect(parsed.signature).toEqual(DEFAULT_CERTIFICATE_LAYOUT.signature);
    expect(visibleCertificateFields(parsed).map((f) => f.key)).toContain(
      "finalScore",
    );
  });

  it("tidak mencetak sebutan penerima pada tata letak lama", () => {
    const parsed = parseCertificateLayoutConfig({
      recipientName: DEFAULT_CERTIFICATE_LAYOUT.recipientName,
    });
    expect(parsed.showRole).toBe(false);
    expect(parsed.role).toEqual(DEFAULT_CERTIFICATE_LAYOUT.role);
    expect(visibleCertificateFields(parsed).map((f) => f.key)).not.toContain(
      "role",
    );
  });

  it("mencetak sebutan penerima bila diaktifkan", () => {
    const parsed = parseCertificateLayoutConfig({ showRole: true });
    expect(visibleCertificateFields(parsed).map((f) => f.key)).toContain(
      "role",
    );
  });

  it("menyembunyikan nilai akhir dan membaca posisi tanda tangan", () => {
    const parsed = parseCertificateLayoutConfig({
      showFinalScore: false,
      signature: { x: 30, y: 80, width: 25 },
    });
    expect(parsed.showFinalScore).toBe(false);
    expect(parsed.signature).toEqual({ x: 30, y: 80, width: 25 });
    expect(visibleCertificateFields(parsed).map((f) => f.key)).toEqual([
      "recipientName",
      "eventTitle",
      "issuedDate",
    ]);
  });

  it("menolak lebar tanda tangan di luar batas dan kembali ke bawaan", () => {
    const parsed = parseCertificateLayoutConfig({
      signature: { x: 30, y: 80, width: 90 },
    });
    expect(parsed.signature).toEqual(DEFAULT_CERTIFICATE_LAYOUT.signature);
  });

  it("membaca posisi tiap tanda tangan dan melengkapi yang belum tersimpan", () => {
    // Tata letak lama hanya menyimpan satu posisi tanda tangan.
    const legacy = parseCertificateLayoutConfig({
      signature: { x: 30, y: 80, width: 25 },
    });
    expect(legacy.signature).toEqual({ x: 30, y: 80, width: 25 });
    expect(legacy.signature2).toEqual(DEFAULT_CERTIFICATE_LAYOUT.signature2);
    expect(legacy.signature3).toEqual(DEFAULT_CERTIFICATE_LAYOUT.signature3);

    const parsed = parseCertificateLayoutConfig({
      signature2: { x: 20, y: 60, width: 12 },
      signature3: { x: 200, y: 60, width: 12 },
    });
    expect(parsed.signature2).toEqual({ x: 20, y: 60, width: 12 });
    expect(parsed.signature3).toEqual(DEFAULT_CERTIFICATE_LAYOUT.signature3);
  });

  it("menyusun posisi awal tanda tangan tanpa tumpang tindih", () => {
    for (const count of [1, 2, 3]) {
      const xs = defaultSignaturePlacements(count)
        .slice(0, count)
        .map((p) => p.x);
      expect(new Set(xs).size).toBe(count);
      expect(xs).toEqual([...xs].sort((a, b) => a - b));
    }
    expect(defaultSignaturePlacements(1)[0]).toEqual(
      DEFAULT_CERTIFICATE_LAYOUT.signature,
    );
  });
});
