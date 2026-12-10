const TURNSTILE_ORIGIN = "https://challenges.cloudflare.com";

/**
 * Header keamanan untuk semua respons. `storageOrigin` adalah origin S3/R2 tempat browser mengunggah
 * dan mengunduh berkas lewat URL sementara. CSP tanpa nonce karena halaman dipra-render.
 */
export function securityHeaders({
  storageOrigin,
  isDev,
}: {
  storageOrigin?: string;
  isDev: boolean;
}) {
  const storage = storageOrigin ? ` ${storageOrigin}` : "";
  const csp = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""} ${TURNSTILE_ORIGIN}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' blob: data:${storage}`,
    `media-src 'self' blob:${storage}`,
    "font-src 'self'",
    `connect-src 'self'${storage}${isDev ? " ws:" : ""}`,
    // Pratinjau PDF di iframe dialihkan dari /api/files ke URL sementara storage.
    `frame-src 'self' ${TURNSTILE_ORIGIN}${storage}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
    ...(isDev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ");
  return [
    // Mode laporan dulu: pelanggaran hanya tercatat di konsol browser, belum diblokir.
    { key: "Content-Security-Policy-Report-Only", value: csp },
    {
      key: "Strict-Transport-Security",
      value: "max-age=31536000; includeSubDomains",
    },
    { key: "X-Content-Type-Options", value: "nosniff" },
    // SAMEORIGIN karena pratinjau PDF memuat /api/files di dalam iframe.
    { key: "X-Frame-Options", value: "SAMEORIGIN" },
    { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
    {
      key: "Permissions-Policy",
      value:
        "camera=(), microphone=(), geolocation=(), payment=(), usb=(), browsing-topics=()",
    },
  ];
}
