import { describe, expect, it } from "vitest";

import { clientIpFrom } from "@/lib/client-ip";

describe("clientIpFrom", () => {
  it("memakai alamat yang ditulis proxy tepercaya", () => {
    expect(clientIpFrom("203.0.113.7", null, 1)).toBe("203.0.113.7");
  });

  it("mengabaikan alamat palsu kiriman klien di depan alamat dari proxy", () => {
    expect(clientIpFrom("1.1.1.1, 203.0.113.7", null, 1)).toBe("203.0.113.7");
    expect(clientIpFrom("1.1.1.1, 2.2.2.2,203.0.113.7", null, 1)).toBe(
      "203.0.113.7",
    );
  });

  it("melewati proxy tepercaya tambahan, mis. Cloudflare di depan Caddy", () => {
    expect(clientIpFrom("1.1.1.1, 203.0.113.7, 172.70.0.1", null, 2)).toBe(
      "203.0.113.7",
    );
  });

  it("memakai entri paling kiri bila rantai lebih pendek dari jumlah proxy", () => {
    expect(clientIpFrom("203.0.113.7", null, 2)).toBe("203.0.113.7");
  });

  it("jatuh ke x-real-ip lalu unknown", () => {
    expect(clientIpFrom(null, " 203.0.113.9 ", 1)).toBe("203.0.113.9");
    expect(clientIpFrom(" , ", null, 1)).toBe("unknown");
  });
});
