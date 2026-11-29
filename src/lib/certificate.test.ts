import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({ getObjectInfo: vi.fn() }));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/db", () => ({ db: {} }));
vi.mock("@/lib/storage", () => ({ getObjectInfo: mocks.getObjectInfo }));

import { previewCustomTemplate, type CertificateData } from "@/lib/certificate";
import { DEFAULT_CERTIFICATE_LAYOUT } from "@/lib/certificate-layout";

const customTemplate = {
  fileId: "file-1",
  fileKey: "files/guru-1/templat.png",
  contentType: "image/png",
  layoutConfig: DEFAULT_CERTIFICATE_LAYOUT,
};
const data = (template: typeof customTemplate | null) =>
  ({ customTemplate: template }) as CertificateData;

beforeEach(() => {
  vi.clearAllMocks();
});

describe("previewCustomTemplate", () => {
  it("mengembalikan templat kustom tanpa key storage jika berkasnya ada", async () => {
    mocks.getObjectInfo.mockResolvedValue({ size: 10 });

    expect(await previewCustomTemplate(data(customTemplate))).toEqual({
      fileId: "file-1",
      contentType: "image/png",
      layoutConfig: DEFAULT_CERTIFICATE_LAYOUT,
    });
    expect(mocks.getObjectInfo).toHaveBeenCalledWith(
      "files/guru-1/templat.png",
    );
  });

  it("memakai tampilan bawaan jika berkas hilang atau storage gagal", async () => {
    mocks.getObjectInfo.mockResolvedValue(null);
    expect(await previewCustomTemplate(data(customTemplate))).toBeNull();

    mocks.getObjectInfo.mockRejectedValue(new Error("storage mati"));
    expect(await previewCustomTemplate(data(customTemplate))).toBeNull();
  });

  it("tidak memeriksa storage untuk templat bawaan", async () => {
    expect(await previewCustomTemplate(data(null))).toBeNull();
    expect(mocks.getObjectInfo).not.toHaveBeenCalled();
  });
});
