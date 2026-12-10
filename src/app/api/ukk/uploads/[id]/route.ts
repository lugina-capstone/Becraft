import { proxyAnalyticsJson } from "@/lib/analytics-bff";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return proxyAnalyticsJson(`/api/ukk/uploads/${encodeURIComponent(id)}`, {
    method: "GET",
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  return proxyAnalyticsJson(`/api/ukk/uploads/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
}
