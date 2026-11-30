import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  tx: {
    submissionDraftFile: { findMany: vi.fn() },
    file: { deleteMany: vi.fn() },
  },
  deleteObject: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/storage", () => ({ deleteObject: mocks.deleteObject }));

import {
  deleteReleasedDraftFiles,
  purgeStoredObjects,
} from "@/lib/draft-files";

const tx = mocks.tx as unknown as Parameters<
  typeof deleteReleasedDraftFiles
>[0];

beforeEach(() => vi.clearAllMocks());

describe("deleteReleasedDraftFiles", () => {
  it("menghapus hanya berkas draf yang tidak dipertahankan", async () => {
    mocks.tx.submissionDraftFile.findMany.mockResolvedValue([
      { file: { id: "f2", key: "uploads/u/b.pdf" } },
    ]);
    const keys = await deleteReleasedDraftFiles(tx, "draft-1", ["f1"]);
    expect(mocks.tx.submissionDraftFile.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { draftId: "draft-1", fileId: { notIn: ["f1"] } },
      }),
    );
    expect(mocks.tx.file.deleteMany).toHaveBeenCalledWith({
      where: { id: { in: ["f2"] } },
    });
    expect(keys).toEqual(["uploads/u/b.pdf"]);
  });

  it("menghapus semua berkas saat draf dikosongkan", async () => {
    mocks.tx.submissionDraftFile.findMany.mockResolvedValue([
      { file: { id: "f1", key: "k1" } },
      { file: { id: "f2", key: "k2" } },
    ]);
    expect(await deleteReleasedDraftFiles(tx, "draft-1", [])).toEqual([
      "k1",
      "k2",
    ]);
  });

  it("tidak menghapus apa pun bila tidak ada berkas yang dilepas", async () => {
    mocks.tx.submissionDraftFile.findMany.mockResolvedValue([]);
    expect(await deleteReleasedDraftFiles(tx, "draft-1", ["f1"])).toEqual([]);
    expect(mocks.tx.file.deleteMany).not.toHaveBeenCalled();
  });
});

describe("purgeStoredObjects", () => {
  it("menghapus setiap objek dan menelan kegagalan storage", async () => {
    mocks.deleteObject
      .mockRejectedValueOnce(new Error("storage mati"))
      .mockResolvedValueOnce(undefined);
    await expect(purgeStoredObjects(["k1", "k2"])).resolves.toBeUndefined();
    expect(mocks.deleteObject).toHaveBeenCalledTimes(2);
  });
});
