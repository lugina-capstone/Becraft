import { describe, expect, it, vi } from "vitest";

import {
  checkHuman,
  HUMAN_CHECK_FAILED,
  HUMAN_CHECK_REJECTED,
  HUMAN_CHECK_REQUIRED,
} from "@/lib/human-check";

describe("checkHuman", () => {
  it("meloloskan form tanpa Turnstile selama honeypot kosong", async () => {
    expect(await checkHuman({ website: "" }, null)).toBeNull();
    expect(await checkHuman(undefined, null)).toBeNull();
  });

  it("menolak honeypot yang terisi tanpa memanggil Turnstile", async () => {
    const verify = vi.fn(async () => true);
    expect(
      await checkHuman({ website: "http://spam", token: "t" }, verify),
    ).toBe(HUMAN_CHECK_REJECTED);
    expect(verify).not.toHaveBeenCalled();
  });

  it("menolak bentuk input yang tidak dikenal", async () => {
    expect(await checkHuman("x", null)).toBe(HUMAN_CHECK_REJECTED);
    expect(await checkHuman({ website: 1 }, null)).toBe(HUMAN_CHECK_REJECTED);
  });

  it("mewajibkan token bila Turnstile aktif", async () => {
    const verify = vi.fn(async () => true);
    expect(await checkHuman({ website: "" }, verify)).toBe(
      HUMAN_CHECK_REQUIRED,
    );
    expect(await checkHuman({ token: "" }, verify)).toBe(HUMAN_CHECK_REQUIRED);
    expect(verify).not.toHaveBeenCalled();
  });

  it("mengikuti hasil verifikasi token", async () => {
    expect(await checkHuman({ token: "ok" }, async () => true)).toBeNull();
    expect(await checkHuman({ token: "bad" }, async () => false)).toBe(
      HUMAN_CHECK_FAILED,
    );
  });
});
