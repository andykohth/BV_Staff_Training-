import { readFile } from "node:fs/promises";
import path from "node:path";
import { sql } from "./db";
import type { Brand, Country, PublicQuizQuestion, SeedData, Slide, Store } from "./types";

const CLOSED_STORE_CODES = new Set(["SVC"]);

let seedCache: SeedData | null = null;

export async function loadSeed(): Promise<SeedData> {
  if (seedCache) return seedCache;
  const file = path.join(process.cwd(), "data", "seed.json");
  const raw = JSON.parse(await readFile(file, "utf8")) as SeedData;
  raw.stores.Singapore = raw.stores.Singapore.filter((s) => !CLOSED_STORE_CODES.has(s.code));
  raw.stores.Malaysia = raw.stores.Malaysia.filter((s) => !CLOSED_STORE_CODES.has(s.code));
  seedCache = raw;
  return raw;
}

export async function getStores(): Promise<SeedData["stores"]> {
  const seed = await loadSeed();
  return seed.stores;
}

export function storesForCountry(stores: SeedData["stores"], country: Country): Store[] {
  return country === "Singapore" ? stores.Singapore : stores.Malaysia;
}

export function findStore(
  stores: SeedData["stores"],
  country: Country,
  code: string,
): Store | undefined {
  return storesForCountry(stores, country).find((s) => s.code === code);
}

function normalizeBrand(brand: Brand): Brand {
  const slides = (brand.slides ?? []).map((slide, i) => ({
    index: slide.index ?? i + 1,
    image: slide.image,
    notes: slide.notes ?? "",
  }));
  return {
    ...brand,
    slides,
    slide_count: brand.slide_count || slides.length,
    videos: brand.videos ?? [],
    quiz: brand.quiz ?? [],
    pass_mark: brand.pass_mark ?? 10,
  };
}

export async function getBrands(): Promise<Brand[]> {
  const seed = await loadSeed();
  const bySlug = new Map(seed.brands.map((b) => [b.slug, normalizeBrand(b)]));
  try {
    const overrides = await sql<{ slug: string; payload: Brand }>(
      "select slug, payload from brand_overrides",
    );
    for (const row of overrides) {
      const payload = typeof row.payload === "string" ? JSON.parse(row.payload) : row.payload;
      bySlug.set(row.slug, normalizeBrand({ ...(bySlug.get(row.slug) ?? payload), ...payload, slug: row.slug }));
    }
  } catch {
    // Database may be unavailable during first paint of a static build.
  }
  return [...bySlug.values()];
}

export async function getBrand(slug: string): Promise<Brand | null> {
  const brands = await getBrands();
  return brands.find((b) => b.slug === slug) ?? null;
}

export function publicQuiz(brand: Brand): PublicQuizQuestion[] {
  return brand.quiz.map((q) => ({
    section: q.section,
    q: q.q,
    options: q.options,
  }));
}

export function brandSummary(brand: Brand) {
  return {
    slug: brand.slug,
    name: brand.name,
    subtitle: brand.subtitle,
    availability: brand.availability,
    stores: brand.stores,
    skus_summary: brand.skus_summary,
    sg_rsp: brand.sg_rsp,
    my_rsp: brand.my_rsp,
    slide_count: brand.slide_count,
    video_count: brand.videos.length,
    quiz_count: brand.quiz.length,
    pass_mark: brand.pass_mark,
  };
}

export function isSafeSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug);
}

export function sanitizeImportedBrand(input: unknown): Brand {
  if (!input || typeof input !== "object") {
    throw new Error("Brand JSON must be an object.");
  }
  const raw = input as Record<string, unknown>;
  const slug = String(raw.slug ?? "").trim().toLowerCase();
  if (!isSafeSlug(slug)) {
    throw new Error("Brand slug must be lowercase letters, numbers, and hyphens.");
  }
  const name = String(raw.name ?? "").trim();
  if (!name) throw new Error("Brand name is required.");

  const quizRaw = Array.isArray(raw.quiz) ? raw.quiz : [];
  if (quizRaw.length === 0) throw new Error("Quiz must contain at least one question.");
  const quiz = quizRaw.map((item, i) => {
    if (!item || typeof item !== "object") throw new Error(`Question ${i + 1} is invalid.`);
    const q = item as Record<string, unknown>;
    const options = Array.isArray(q.options) ? q.options.map((o) => String(o)) : [];
    if (options.length < 2) throw new Error(`Question ${i + 1} needs at least two options.`);
    const answer = Number(q.answer);
    if (!Number.isInteger(answer) || answer < 0 || answer >= options.length) {
      throw new Error(`Question ${i + 1} has an invalid answer index.`);
    }
    const text = String(q.q ?? "").trim();
    if (!text) throw new Error(`Question ${i + 1} is missing the question text.`);
    return {
      section: String(q.section ?? "General"),
      q: text,
      options,
      answer,
      why: String(q.why ?? ""),
    };
  });

  const slidesRaw = Array.isArray(raw.slides) ? raw.slides : [];
  const slides: Slide[] = slidesRaw.map((item, i) => {
    const s = (item ?? {}) as Record<string, unknown>;
    return {
      index: Number(s.index ?? i + 1),
      image: String(s.image ?? ""),
      notes: String(s.notes ?? ""),
    };
  });

  const videos = Array.isArray(raw.videos) ? raw.videos.map((v) => String(v)) : [];
  const blob = JSON.stringify(raw).toLowerCase();
  if (blob.includes("cost price") || blob.includes("wholesale price") || blob.includes("supplier cost")) {
    throw new Error("Imported brand data must not include internal cost or wholesale prices.");
  }

  return normalizeBrand({
    slug,
    name,
    subtitle: String(raw.subtitle ?? ""),
    availability: String(raw.availability ?? "Both SG & MY"),
    stores: String(raw.stores ?? ""),
    skus_summary: String(raw.skus_summary ?? ""),
    sg_rsp: String(raw.sg_rsp ?? ""),
    my_rsp: String(raw.my_rsp ?? ""),
    slide_count: Number(raw.slide_count ?? slides.length),
    slides,
    videos,
    pass_mark: Number(raw.pass_mark ?? Math.ceil(quiz.length * 0.8)),
    quiz,
  });
}

export const BRAND_IMPORT_TEMPLATE = {
  slug: "example-brand",
  name: "Example Brand",
  subtitle: "Short brand line",
  availability: "Both SG & MY",
  stores: "SG: SPP · MY: MTG",
  skus_summary: "0 unique SKUs",
  sg_rsp: "S$0 – S$0",
  my_rsp: "RM 0 – RM 0",
  slide_count: 1,
  slides: [
    {
      index: 1,
      image: "slides/example-brand/slide-01.webp",
      notes: "Trainer notes for slide 1.",
    },
  ],
  videos: ["example-brand_video_1.mp4"],
  pass_mark: 10,
  quiz: [
    {
      section: "Heritage",
      q: "Sample single-choice question?",
      options: ["Option A", "Option B", "Option C", "Option D"],
      answer: 1,
      why: "Explain why option B is correct.",
    },
  ],
};
