/**
 * IP klien dari `x-forwarded-for`. Setiap proxy menambahkan alamat pengirimnya di ujung kanan,
 * jadi hanya `trustedProxyCount` entri terakhir yang bisa dipercaya; entri di kirinya dikirim klien
 * dan bisa dipalsukan.
 */
export function clientIpFrom(
  forwardedFor: string | null,
  realIp: string | null,
  trustedProxyCount: number,
) {
  const hops = (forwardedFor ?? "")
    .split(",")
    .map((hop) => hop.trim())
    .filter(Boolean);
  return (
    hops[Math.max(0, hops.length - trustedProxyCount)] ||
    realIp?.trim() ||
    "unknown"
  );
}
