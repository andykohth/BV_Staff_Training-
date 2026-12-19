import { requireAdmin } from "@/lib/admin-auth";
import { dashboardPayload } from "@/lib/admin-data";
import { csvEscape, withBom } from "@/lib/time";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const data = await dashboardPayload();
  const header = ["country", "store_code", "store_name", ...data.brands.map((b) => b.name)];
  const lines = [
    header.map(csvEscape).join(","),
    ...data.matrix.map((row) =>
      [
        row.country,
        row.store_code,
        row.store_name,
        ...row.brands.map((b) => `${b.passed}/${b.attempts}`),
      ]
        .map(csvEscape)
        .join(","),
    ),
  ];
  return new Response(withBom(lines.join("\n")), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": 'attachment; filename="bv-store-brand-matrix.csv"',
      "cache-control": "private, no-store",
    },
  });
}
