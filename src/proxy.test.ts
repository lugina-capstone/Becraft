import { NextRequest } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { proxy } from "./proxy";

function request(path: string, cookie?: string) {
  return new NextRequest(`https://becraft.test${path}`, {
    headers: cookie ? { cookie } : undefined,
  });
}

afterEach(() => vi.unstubAllEnvs());

describe("development routes", () => {
  it.each([undefined, "__Secure-better-auth.session_token=fixture"])(
    "returns 404 before the auth redirect in production (cookie: %s)",
    (cookie) => {
      vi.stubEnv("NODE_ENV", "production");
      const response = proxy(request("/dev/ui?role=administrator", cookie));
      expect(response.status).toBe(404);
      expect(response.headers.get("location")).toBeNull();
    },
  );

  it("passes through the gallery in development without a session", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(proxy(request("/dev/ui")).headers.get("x-middleware-next")).toBe(
      "1",
    );
  });

  it("keeps the usual login redirect for protected production pages", () => {
    vi.stubEnv("NODE_ENV", "production");
    const response = proxy(request("/beranda?tab=acara"));
    expect(response.status).toBe(307);
    const location = new URL(response.headers.get("location")!);
    expect(location.pathname).toBe("/masuk");
    expect(location.searchParams.get("callbackURL")).toBe("/beranda?tab=acara");
  });
});
