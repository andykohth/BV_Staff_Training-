import { requireAdmin } from "@/lib/admin-auth";
import { BRAND_IMPORT_TEMPLATE } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  return new Response(JSON.stringify(BRAND_IMPORT_TEMPLATE, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": 'attachment; filename="bv-brand-quiz-template.json"',
      "cache-control": "private, no-store",
    },
  });
}
