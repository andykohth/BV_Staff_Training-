import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) {
    return new Response("Not found", { status: 404 });
  }
  const rows = await sql<{ mime: string; filename: string; bytes: Buffer | Uint8Array }>(
    "select mime, filename, bytes from uploaded_media where id = $1",
    [id],
  );
  const row = rows[0];
  if (!row) return new Response("Not found", { status: 404 });
  const body = Buffer.isBuffer(row.bytes) ? row.bytes : Buffer.from(row.bytes);
  return new Response(body, {
    headers: {
      "content-type": row.mime,
      "content-disposition": `inline; filename="${row.filename.replace(/"/g, "")}"`,
      "cache-control": "public, max-age=3600",
    },
  });
}
