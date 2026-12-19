import { findStore, getBrand, getStores } from "@/lib/catalog";
import { sql } from "@/lib/db";
import { allowRequest, clientKey } from "@/lib/rate-limit";
import { formatSgt } from "@/lib/time";
import type { Country } from "@/lib/types";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!allowRequest(`quiz:${clientKey(request)}`, 30, 60 * 60 * 1000)) {
    return Response.json({ error: "Too many submissions. Please wait and try again." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ error: "Invalid JSON body." }, { status: 400 });
  }

  const staffName = String(body.staff_name ?? "").trim();
  const staffId = String(body.staff_id ?? "").trim();
  const country = String(body.country ?? "") as Country;
  const storeCode = String(body.store_code ?? "").trim().toUpperCase();
  const brandSlug = String(body.brand_slug ?? "").trim();
  const answers = Array.isArray(body.answers) ? body.answers.map((a) => Number(a)) : [];

  if (!staffName) return Response.json({ error: "Staff Full Name is required." }, { status: 400 });
  if (country !== "Singapore" && country !== "Malaysia") {
    return Response.json({ error: "Country must be Singapore or Malaysia." }, { status: 400 });
  }
  if (storeCode === "SVC") {
    return Response.json({ error: "SVC VivoCity is closed and cannot be selected." }, { status: 400 });
  }

  const stores = await getStores();
  const store = findStore(stores, country, storeCode);
  if (!store) {
    return Response.json({ error: "Select an open Better Vision store for the chosen country." }, { status: 400 });
  }

  const brand = await getBrand(brandSlug);
  if (!brand) return Response.json({ error: "Unknown brand." }, { status: 404 });
  if (answers.length !== brand.quiz.length) {
    return Response.json({ error: "Answer every question before submitting." }, { status: 400 });
  }

  const review = brand.quiz.map((question, index) => {
    const selected = Number.isInteger(answers[index]) ? answers[index] : null;
    const valid = selected !== null && selected >= 0 && selected < question.options.length;
    const chosen = valid ? selected : null;
    const correct = chosen === question.answer;
    return {
      index,
      section: question.section,
      q: question.q,
      options: question.options,
      selected: chosen,
      answer: question.answer,
      correct,
      why: question.why,
    };
  });

  if (review.some((item) => item.selected === null)) {
    return Response.json({ error: "Each answer must be a valid option." }, { status: 400 });
  }

  const score = review.filter((item) => item.correct).length;
  const total = brand.quiz.length;
  const percentage = Math.round((score / total) * 10000) / 100;
  const result = percentage >= 80 ? "PASSED" : "REVIEW & RETAKE";
  const missed = review.filter((item) => !item.correct);
  const submittedAtSgt = formatSgt();

  const rows = await sql<{ id: string }>(
    `insert into quiz_submissions (
      submitted_at_sgt, staff_name, staff_id, country, store_code, store_name,
      brand_slug, brand_name, score, total_questions, percentage, result, answers_json, missed_json
    ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13::jsonb,$14::jsonb)
    returning id`,
    [
      submittedAtSgt,
      staffName,
      staffId || null,
      country,
      store.code,
      store.name,
      brand.slug,
      brand.name,
      score,
      total,
      percentage,
      result,
      JSON.stringify(review),
      JSON.stringify(missed),
    ],
  );

  return Response.json({
    id: rows[0]?.id,
    submitted_at_sgt: submittedAtSgt,
    staff_name: staffName,
    staff_id: staffId || null,
    country,
    store_code: store.code,
    store_name: store.name,
    brand_slug: brand.slug,
    brand_name: brand.name,
    score,
    total_questions: total,
    percentage,
    result,
    review,
  });
}
