import { requireAdmin } from "@/lib/admin-auth";
import { isSafeSlug } from "@/lib/catalog";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

const ALLOWED: Record<string, string[]> = {
  slide: ["image/webp", "image/jpeg", "image/png", "application/pdf"],
  pdf: ["application/pdf"],
  video: ["video/mp4"],
};

const MAX_BYTES = 25 * 1024 * 1024;

export async function GET(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const url = new URL(request.url);
  const slug = url.searchParams.get("brand") ?? "";
  const rows = slug
    ? await sql(
        "select id, brand_slug, kind, filename, mime, created_at from uploaded_media where brand_slug = $1 order by created_at desc",
        [slug],
      )
    : await sql(
        "select id, brand_slug, kind, filename, mime, created_at from uploaded_media order by created_at desc",
      );
  return Response.json({ media: rows }, { headers: { "cache-control": "private, no-store" } });
}

export async function POST(request: Request) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const form = await request.formData();
  const brandSlug = String(form.get("brand_slug") ?? "").trim().toLowerCase();
  const kind = String(form.get("kind") ?? "").trim();
  const file = form.get("file");
  if (!isSafeSlug(brandSlug)) {
    return Response.json({ error: "Valid brand slug is required." }, { status: 400 });
  }
  if (!ALLOWED[kind]) {
    return Response.json({ error: "Kind must be slide, pdf, or video." }, { status: 400 });
  }
  if (!(file instanceof File)) {
    return Response.json({ error: "Choose a file to upload." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return Response.json({ error: "File is larger than 25 MB." }, { status: 400 });
  }
  const mime = file.type || "application/octet-stream";
  if (!ALLOWED[kind].includes(mime)) {
    return Response.json({ error: `Unsupported file type ${mime} for ${kind}.` }, { status: 400 });
  }
  const bytes = Buffer.from(await file.arrayBuffer());
  const rows = await sql<{ id: string }>(
    `insert into uploaded_media (brand_slug, kind, filename, mime, bytes)
     values ($1, $2, $3, $4, $5)
     returning id`,
    [brandSlug, kind, file.name.slice(0, 180), mime, bytes],
  );
  return Response.json({ ok: true, id: rows[0]?.id, url: `/api/media/${rows[0]?.id}` });
}
