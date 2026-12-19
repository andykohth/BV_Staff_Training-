import { requireAdmin } from "@/lib/admin-auth";
import { getBrand } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const denied = await requireAdmin(request);
  if (denied) return denied;
  const { slug } = await params;
  const brand = await getBrand(slug);
  if (!brand) return Response.json({ error: "Unknown brand." }, { status: 404 });
  return new Response(JSON.stringify(brand, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="${brand.slug}-quiz.json"`,
      "cache-control": "private, no-store",
    },
  });
}
