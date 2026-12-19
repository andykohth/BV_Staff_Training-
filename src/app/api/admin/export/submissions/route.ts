import { requireAdmin } from "@/lib/admin-auth";
import { listSubmissions } from "@/lib/admin-data";
import { csvEscape, withBom } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const url = new URL(request.url);
  const rows = await listSubmissions({
    brand: url.searchParams.get("brand") ?? undefined,
    country: url.searchParams.get("country") ?? undefined,
    store: url.searchParams.get("store") ?? undefined,
    result: url.searchParams.get("result") ?? undefined,
    staff: url.searchParams.get("staff") ?? undefined,
  });
  const header = [
    "id",
    "submitted_at_sgt",
    "staff_name",
    "staff_id",
    "country",
    "store_code",
    "store_name",
    "brand_slug",
    "brand_name",
    "score",
    "total_questions",
    "percentage",
    "result",
    "missed_json",
  ];
  const lines = [
    header.join(","),
    ...rows.map((row) =>
      [
        row.id,
        row.submitted_at_sgt,
        row.staff_name,
        row.staff_id,
        row.country,
        row.store_code,
        row.store_name,
        row.brand_slug,
        row.brand_name,
        row.score,
        row.total_questions,
        row.percentage,
        row.result,
        JSON.stringify(row.missed_json),
      ]
        .map(csvEscape)
        .join(","),
    ),
  ];
  return new Response(withBom(lines.join("\n")), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="bv-quiz-submissions.csv"',
      "cache-control": "private, no-store",
    },
  });
}
