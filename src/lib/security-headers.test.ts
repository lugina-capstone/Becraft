import { describe, expect, it } from "vitest";

import { securityHeaders } from "@/lib/security-headers";

const byKey = (options: Parameters<typeof securityHeaders>[0]) =>
  Object.fromEntries(securityHeaders(options).map((h) => [h.key, h.value]));

describe("securityHeaders", () => {
  it("mengirim CSP dalam mode laporan beserta header dasar", () => {
    const headers = byKey({ isDev: false });
    expect(headers["Content-Security-Policy"]).toBeUndefined();
    expect(headers["Content-Security-Policy-Report-Only"]).toContain(
      "object-src 'none'",
    );
    expect(headers["X-Content-Type-Options"]).toBe("nosniff");
    expect(headers["X-Frame-Options"]).toBe("SAMEORIGIN");
    expect(headers["Strict-Transport-Security"]).toContain("max-age=");
    expect(headers["Permissions-Policy"]).toContain("camera=()");
  });

  it("mengizinkan origin storage untuk unggah, gambar, dan video", () => {
    const csp = byKey({
      storageOrigin: "https://abc.r2.cloudflarestorage.com",
      isDev: false,
    })["Content-Security-Policy-Report-Only"];
    for (const directive of [
      "connect-src",
      "img-src",
      "media-src",
      "frame-src",
    ]) {
      expect(csp).toMatch(
        new RegExp(
          `${directive} [^;]*https://abc\\.r2\\.cloudflarestorage\\.com`,
        ),
      );
    }
    expect(csp).toContain(
      "frame-src 'self' https://challenges.cloudflare.com https://abc.r2.cloudflarestorage.com",
    );
  });

  it("hanya melonggarkan eval dan websocket di development", () => {
    const production = byKey({ isDev: false })[
      "Content-Security-Policy-Report-Only"
    ];
    const development = byKey({ isDev: true })[
      "Content-Security-Policy-Report-Only"
    ];
    expect(production).not.toContain("unsafe-eval");
    expect(production).toContain("upgrade-insecure-requests");
    expect(development).toContain("'unsafe-eval'");
    expect(development).not.toContain("upgrade-insecure-requests");
  });
});
