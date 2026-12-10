import { proxyAnalyticsJson } from "@/lib/analytics-bff";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const { searchParams } = new URL(request.url);
  const query = new URLSearchParams();

  for (const key of ["ngram_mode", "cloud_theme", "max_words"]) {
    const val = searchParams.get(key);
    if (val !== null) query.set(key, val);
  }

  const qs = query.toString();
  const path = `/api/technostress/uploads/${encodeURIComponent(id)}${qs ? `?${qs}` : ""}`;

  return proxyAnalyticsJson(path, {
    method: "GET",
  });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const path = `/api/technostress/uploads/${encodeURIComponent(id)}`;

  return proxyAnalyticsJson(path, {
    method: "DELETE",
  });
}
