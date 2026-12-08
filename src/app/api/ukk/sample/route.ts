import { proxyAnalyticsJson } from "@/lib/analytics-bff";

export async function GET() {
  return proxyAnalyticsJson("/api/ukk/sample", {
    method: "GET",
  });
}
