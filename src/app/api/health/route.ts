import { readdir } from "node:fs/promises";
import path from "node:path";
import { getBrands, getStores } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export async function GET() {
  const [brands, stores] = await Promise.all([getBrands(), getStores()]);
  const assets = path.join(process.cwd(), "public", "__cursor", "assets");
  const videos = (await readdir(path.join(assets, "videos")).catch(() => [])).filter((f) => f.endsWith(".mp4"));
  let slides = 0;
  for (const brand of brands) {
    const dir = path.join(assets, "slides", brand.slug);
    slides += (await readdir(dir).catch(() => [])).filter((f) => f.endsWith(".webp")).length;
  }
  return Response.json({
    brands: brands.length,
    brand_slugs: brands.map((b) => b.slug),
    slides,
    videos: videos.length,
    video_files: videos.sort(),
    quiz_questions: brands.reduce((sum, b) => sum + b.quiz.length, 0),
    stores_sg: stores.Singapore.map((s) => s.code),
    stores_my: stores.Malaysia.map((s) => s.code),
  });
}
