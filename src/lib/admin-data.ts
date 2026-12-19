import { getBrands, getStores } from "./catalog";
import { sql } from "./db";
import type { SubmissionRow } from "./types";

export type SubmissionFilters = {
  brand?: string;
  country?: string;
  store?: string;
  result?: string;
  staff?: string;
};

export async function listSubmissions(filters: SubmissionFilters = {}): Promise<SubmissionRow[]> {
  const clauses: string[] = [];
  const params: unknown[] = [];
  const add = (sqlText: string, value: unknown) => {
    params.push(value);
    clauses.push(sqlText.replace("?", `$${params.length}`));
  };
  if (filters.brand) add("brand_slug = ?", filters.brand);
  if (filters.country) add("country = ?", filters.country);
  if (filters.store) add("store_code = ?", filters.store);
  if (filters.result) add("result = ?", filters.result);
  if (filters.staff) add("staff_name ilike ?", `%${filters.staff}%`);
  const where = clauses.length ? `where ${clauses.join(" and ")}` : "";
  return sql<SubmissionRow>(
    `select id, submitted_at, submitted_at_sgt, staff_name, staff_id, country, store_code, store_name,
            brand_slug, brand_name, score, total_questions, percentage, result, answers_json, missed_json
     from quiz_submissions ${where}
     order by submitted_at desc`,
    params,
  );
}

export async function dashboardPayload(filters: SubmissionFilters = {}) {
  const [stores, brands, all, filtered] = await Promise.all([
    getStores(),
    getBrands(),
    listSubmissions(),
    listSubmissions(filters),
  ]);

  const uniqueCertified = new Set(
    all.filter((row) => row.result === "PASSED").map((row) => `${row.staff_name}|${row.store_code}`),
  ).size;
  const passRate = all.length ? (all.filter((r) => r.result === "PASSED").length / all.length) * 100 : 0;
  const sg = all.filter((r) => r.country === "Singapore");
  const my = all.filter((r) => r.country === "Malaysia");
  const rate = (rows: SubmissionRow[]) =>
    rows.length ? (rows.filter((r) => r.result === "PASSED").length / rows.length) * 100 : 0;

  const openStores = [
    ...stores.Singapore.map((s) => ({ ...s, country: "Singapore" })),
    ...stores.Malaysia.map((s) => ({ ...s, country: "Malaysia" })),
  ];

  const matrix = openStores.map((store) => ({
    country: store.country,
    store_code: store.code,
    store_name: store.name,
    brands: brands.map((brand) => {
      const rows = all.filter((r) => r.store_code === store.code && r.brand_slug === brand.slug);
      return {
        slug: brand.slug,
        name: brand.name,
        passed: rows.filter((r) => r.result === "PASSED").length,
        attempts: rows.length,
      };
    }),
  }));

  return {
    kpis: {
      total_submissions: all.length,
      unique_staff_certified: uniqueCertified,
      overall_pass_rate: Math.round(passRate * 10) / 10,
      sg_pass_rate: Math.round(rate(sg) * 10) / 10,
      my_pass_rate: Math.round(rate(my) * 10) / 10,
    },
    stores,
    brands: brands.map((b) => ({ slug: b.slug, name: b.name })),
    matrix,
    submissions: filtered,
  };
}
