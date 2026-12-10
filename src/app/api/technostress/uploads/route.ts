import { proxyAnalyticsJson } from "@/lib/analytics-bff";

export async function GET() {
  return proxyAnalyticsJson("/api/technostress/uploads", {
    method: "GET",
  });
}
