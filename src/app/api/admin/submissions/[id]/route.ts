import { requireAdmin } from "@/lib/admin-auth";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { id } = await params;
  const rows = await sql("select * from quiz_submissions where id = $1", [id]);
  if (!rows[0]) return Response.json({ error: "Not found." }, { status: 404 });
  return Response.json(rows[0], { headers: { "cache-control": "private, no-store" } });
}

export async function DELETE(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { id } = await params;
  await sql("delete from quiz_submissions where id = $1", [id]);
  return Response.json({ ok: true });
}
