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
  layout: "custom",
  customTemplate: {
    fileId: "file-1",
    fileKey: "files/guru-1/templat.pdf",
    contentType: "application/pdf",
    layoutConfig: DEFAULT_CERTIFICATE_LAYOUT,
  },
} satisfies CertificateData;

afterEach(() => {
  vi.restoreAllMocks();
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
});
