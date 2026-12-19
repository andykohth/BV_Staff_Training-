import { requireAdmin } from "@/lib/admin-auth";
import { dashboardPayload } from "@/lib/admin-data";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const url = new URL(request.url);
  const payload = await dashboardPayload({
    brand: url.searchParams.get("brand") ?? undefined,
    country: url.searchParams.get("country") ?? undefined,
    store: url.searchParams.get("store") ?? undefined,
    result: url.searchParams.get("result") ?? undefined,
    staff: url.searchParams.get("staff") ?? undefined,
  });
  return Response.json(payload, { headers: { "cache-control": "private, no-store" } });
}
