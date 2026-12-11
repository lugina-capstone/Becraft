import { apiError } from "@/lib/api/response";
import { loadCertificate } from "@/lib/certificate";
import { renderCertificatePdf } from "@/lib/certificate-pdf";
import { getCurrentUser } from "@/lib/session";
import { limitUserAction } from "@/lib/user-rate-limit";

/** Unduh sertifikat sebagai PDF; hanya pemilik, Administrator, dan anggota organisasi penyelenggara. */
export async function GET(
  request: Request,
  ctx: RouteContext<"/api/sertifikat/[number]/pdf">,
) {
  const user = await getCurrentUser();
  if (!user) {
    return apiError(401, "unauthorized", "Silakan masuk terlebih dahulu");
  }
  const limited = await limitUserAction("download", user.id);
  if (limited) return limited;
  const { number } = await ctx.params;
  const data = await loadCertificate(decodeURIComponent(number), user);
  if (!data) return apiError(404, "not_found", "Sertifikat tidak ditemukan");
  const bytes = await renderCertificatePdf(data);
  const preview = new URL(request.url).searchParams.get("pratinjau") === "1";
  return new Response(new Uint8Array(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${preview ? "inline" : "attachment"}; filename="sertifikat-${data.number}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
