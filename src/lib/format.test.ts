import { describe, expect, it } from "vitest";

import {
  formatDate,
  formatDateTime,
  formatScore,
  isValidDate,
  parseWibInput,
  toWibInput,
} from "@/lib/format";

describe("formatScore", () => {
  it("membulatkan nilai ke 2 desimal tanpa galat floating point", () => {
    expect(formatScore(55.00000000000001)).toBe("55");
    expect(formatScore(76.666666)).toBe("76.67");
    expect(formatScore(90)).toBe("90");
  });
});

describe("toWibInput", () => {
  it("mengubah Date ke nilai datetime-local WIB dan kembali lagi", () => {
    const date = new Date("2026-12-04T20:30:00Z");
    expect(toWibInput(date)).toBe("2026-12-05T03:30");
    expect(parseWibInput(toWibInput(date))).toEqual(date);
  });

  it("menangani nilai tanggal sementara/tidak valid tanpa RangeError", () => {
    const malformed = parseWibInput("20266-12-15T14:07");
    expect(isValidDate(malformed)).toBe(false);
    expect(formatDate(malformed)).toBe("—");
    expect(formatDateTime(malformed)).toBe("—");
    expect(toWibInput(malformed)).toBe("");
    expect(isValidDate(parseWibInput(""))).toBe(false);
  });
});
