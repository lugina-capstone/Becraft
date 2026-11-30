import { describe, expect, it } from "vitest";

import {
  beritaAcaraAvailability,
  canDeleteEvent,
  canInviteToTeam,
  canRemoveTeamMember,
  certificateNumber,
  eventEndedAt,
  milestoneDueOrderViolations,
  eventPhase,
  finalScore,
  milestoneScore,
  organizationEventStatus,
  sameMinute,
  shouldIssueCertificate,
  unlockedMilestoneIndex,
} from "@/lib/event-rules";

const now = new Date("2026-05-10T00:00:00Z");
const day = 24 * 60 * 60 * 1000;

describe("event rules", () => {
  it("melabeli acara terbit yang sudah lewat tanggal akhirnya sebagai Selesai", () => {
    const past = {
      startsAt: new Date(now.getTime() - 3 * day),
      endsAt: new Date(now.getTime() - day),
    };
    expect(
      organizationEventStatus({ ...past, status: "PUBLISHED" }, now).label,
    ).toBe("Selesai");
    expect(
      organizationEventStatus(
        { status: "PUBLISHED", startsAt: past.startsAt, endsAt: null },
        now,
      ).label,
    ).toBe("Aktif");
    expect(
      organizationEventStatus({ ...past, status: "ARCHIVED" }, now).label,
    ).toBe("Diarsipkan");
  });

  it("menentukan fase acara dari status dan tanggal", () => {
    const base = {
      startsAt: new Date(now.getTime() - day),
      endsAt: new Date(now.getTime() + day),
    };
    expect(eventPhase({ ...base, status: "DRAFT" }, now)).toBe("draft");
    expect(eventPhase({ ...base, status: "PUBLISHED" }, now)).toBe("ongoing");
    expect(eventPhase({ ...base, status: "CLOSED" }, now)).toBe("finished");
    expect(
      eventPhase(
        {
          status: "PUBLISHED",
          startsAt: new Date(now.getTime() + day),
          endsAt: null,
        },
        now,
      ),
    ).toBe("upcoming");
  });

  it("menghitung nilai milestone tanpa bobot", () => {
    expect(milestoneScore([4, 4, 4, 4])).toEqual({
      total: 16,
      max: 20,
      score: 80,
    });
    expect(milestoneScore([5, 3])).toEqual({ total: 8, max: 10, score: 80 });
  });

  it("nilai akhir rata-rata, kosong jika ada milestone belum dinilai", () => {
    expect(finalScore([80, 90, 70])).toBe(80);
    expect(finalScore([80, null])).toBeNull();
    expect(finalScore([])).toBeNull();
  });

  it("sertifikat terbit hanya jika nilai akhir ≥ KKM", () => {
    expect(
      shouldIssueCertificate({
        certificateEnabled: true,
        kkm: 75,
        milestoneScores: [80, 76],
      }),
    ).toBe(true);
    expect(
      shouldIssueCertificate({
        certificateEnabled: true,
        kkm: 75,
        milestoneScores: [70, 76],
      }),
    ).toBe(false);
    expect(
      shouldIssueCertificate({
        certificateEnabled: false,
        kkm: 75,
        milestoneScores: [90],
      }),
    ).toBe(false);
  });

  it("milestone berikutnya terbuka setelah tugas dan survei", () => {
    const m = (submitted: boolean, surveyDone: boolean) => ({
      submitted,
      surveyDone,
      hasSurvey: true,
    });
    expect(
      unlockedMilestoneIndex([m(false, false), m(false, false)], false),
    ).toBe(-1);
    expect(
      unlockedMilestoneIndex([m(false, false), m(false, false)], true),
    ).toBe(0);
    expect(
      unlockedMilestoneIndex([m(true, false), m(false, false)], true),
    ).toBe(0);
    expect(unlockedMilestoneIndex([m(true, true), m(false, false)], true)).toBe(
      1,
    );
    expect(unlockedMilestoneIndex([m(true, true), m(true, true)], true)).toBe(
      1,
    );
  });

  it("aturan tim: slot, tim lain, dan keluarkan sebelum mulai", () => {
    expect(
      canInviteToTeam({
        maxMembers: 4,
        joined: 2,
        pending: 1,
        inviteeHasTeam: false,
      }).allowed,
    ).toBe(true);
    expect(
      canInviteToTeam({
        maxMembers: 4,
        joined: 3,
        pending: 1,
        inviteeHasTeam: false,
      }).allowed,
    ).toBe(false);
    expect(
      canInviteToTeam({
        maxMembers: 4,
        joined: 1,
        pending: 0,
        inviteeHasTeam: true,
      }).allowed,
    ).toBe(false);
    expect(canRemoveTeamMember(false, false).allowed).toBe(true);
    expect(canRemoveTeamMember(true, false).allowed).toBe(false);
    expect(canRemoveTeamMember(false, true).allowed).toBe(false);
  });

  it("acara dengan peserta tidak bisa dihapus", () => {
    expect(canDeleteEvent("DRAFT", 3).allowed).toBe(true);
    expect(canDeleteEvent("PUBLISHED", 0).allowed).toBe(true);
    expect(canDeleteEvent("PUBLISHED", 1).allowed).toBe(false);
  });

  it("nomor sertifikat memakai tahun terbit dan kode acak kapital", () => {
    expect(certificateNumber("a1b2c3d4", now)).toBe("BCR-2026-A1B2C3D4");
  });
});

describe("eventEndedAt", () => {
  const endsAt = new Date("2026-12-19T16:59:00.000Z");
  const closedEarly = new Date("2026-11-29T18:00:00.000Z");

  it("memakai waktu penutupan jika acara ditutup sebelum jadwal akhir", () => {
    expect(eventEndedAt({ endsAt, closedAt: closedEarly })).toBe(closedEarly);
    expect(eventEndedAt({ endsAt: null, closedAt: closedEarly })).toBe(
      closedEarly,
    );
  });

  it("memakai jadwal akhir jika acara tidak ditutup lebih awal", () => {
    expect(eventEndedAt({ endsAt, closedAt: null })).toBe(endsAt);
    expect(
      eventEndedAt({ endsAt, closedAt: new Date("2026-12-20T00:00:00.000Z") }),
    ).toBe(endsAt);
    expect(eventEndedAt({ endsAt: null, closedAt: null })).toBeNull();
  });
});

describe("sameMinute", () => {
  it("menganggap tanggal tersimpan berdetik sama dengan kiriman form bermenit", () => {
    const stored = new Date("2026-12-16T10:48:59.389Z");
    expect(sameMinute(new Date("2026-12-16T10:48:00Z"), stored)).toBe(true);
    expect(sameMinute(new Date("2026-12-16T10:47:00Z"), stored)).toBe(false);
    expect(sameMinute(new Date("2026-12-16T10:49:00Z"), stored)).toBe(false);
  });
});

describe("milestoneDueOrderViolations", () => {
  const at = (iso: string) => new Date(iso);

  it("menerima tenggat yang tanggalnya terus bertambah", () => {
    expect(
      milestoneDueOrderViolations([
        at("2026-11-29T16:59:00.000Z"),
        at("2026-11-30T16:59:00.000Z"),
        at("2026-12-05T03:00:00.000Z"),
      ]),
    ).toEqual([]);
  });

  it("menolak tenggat yang lebih awal atau di tanggal WIB yang sama", () => {
    expect(
      milestoneDueOrderViolations([
        at("2026-11-29T03:00:00.000Z"),
        // Masih 29 Nov WIB walau jamnya lebih akhir.
        at("2026-11-29T16:59:00.000Z"),
        at("2026-11-28T03:00:00.000Z"),
      ]),
    ).toEqual([1, 2]);
  });

  it("membandingkan tanggal menurut WIB, bukan UTC", () => {
    // 29 Nov 23.59 WIB dan 30 Nov 00.30 WIB sama-sama 29 Nov di UTC.
    expect(
      milestoneDueOrderViolations([
        at("2026-11-29T16:59:00.000Z"),
        at("2026-11-29T17:30:00.000Z"),
      ]),
    ).toEqual([]);
  });

  it("melewati milestone tanpa tenggat", () => {
    expect(
      milestoneDueOrderViolations([
        at("2026-11-29T03:00:00.000Z"),
        null,
        at("2026-11-30T03:00:00.000Z"),
      ]),
    ).toEqual([]);
  });
});

describe("beritaAcaraAvailability", () => {
  const now = new Date("2026-12-10T00:00:00Z");
  const base = {
    startsAt: new Date("2026-12-01T00:00:00Z"),
    endsAt: new Date("2026-12-20T00:00:00Z"),
    closedAt: null,
  };

  it("menolak acara yang masih terbuka", () => {
    expect(beritaAcaraAvailability({ ...base, status: "PUBLISHED" }, now)).toBe(
      "open",
    );
  });

  it("menerima acara yang lewat tanggal akhir atau ditutup setelah mulai", () => {
    expect(
      beritaAcaraAvailability(
        {
          ...base,
          status: "PUBLISHED",
          endsAt: new Date("2026-12-05T00:00:00Z"),
        },
        now,
      ),
    ).toBe("ready");
    expect(
      beritaAcaraAvailability(
        {
          ...base,
          status: "CLOSED",
          closedAt: new Date("2026-12-03T00:00:00Z"),
        },
        now,
      ),
    ).toBe("ready");
  });

  it("menolak acara yang ditutup sebelum jadwal mulainya, juga setelah diarsipkan", () => {
    const closedAt = new Date("2026-11-25T00:00:00Z");
    expect(
      beritaAcaraAvailability({ ...base, status: "CLOSED", closedAt }, now),
    ).toBe("never_started");
    expect(
      beritaAcaraAvailability({ ...base, status: "ARCHIVED", closedAt }, now),
    ).toBe("never_started");
  });
});
