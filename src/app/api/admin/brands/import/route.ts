import { requireAdmin } from "@/lib/admin-auth";
import { sanitizeImportedBrand } from "@/lib/catalog";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  let payload: unknown;
  const contentType = request.headers.get("content-type") ?? "";
  try {
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      const file = form.get("file");
      const pasted = String(form.get("json") ?? "");
      if (file instanceof File) {
        payload = JSON.parse(await file.text());
      } else if (pasted.trim()) {
        payload = JSON.parse(pasted);
      } else {
        return Response.json({ error: "Upload or paste Brand/Quiz JSON." }, { status: 400 });
      }
    } else {
      payload = await request.json();
    }
  } catch {
    return Response.json({ error: "Could not parse Brand/Quiz JSON." }, { status: 400 });
  }

  try {
    const brand = sanitizeImportedBrand(payload);
    await sql(
      `insert into brand_overrides (slug, payload, updated_at)
       values ($1, $2::jsonb, now())
       on conflict (slug) do update set payload = excluded.payload, updated_at = now()`,
      [brand.slug, JSON.stringify(brand)],
    );
    return Response.json({ ok: true, slug: brand.slug, name: brand.name, quiz_count: brand.quiz.length });
  } catch (error) {
    return Response.json(
      { error: error instanceof Error ? error.message : "Import validation failed." },
      { status: 400 },
    );
  }
}
