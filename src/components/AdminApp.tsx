"use client";

import { useEffect, useMemo, useState } from "react";
import type { Store, SubmissionRow } from "@/lib/types";

type ReviewItem = {
  index: number;
  section?: string;
  q: string;
  options: string[];
  selected: number | null;
  answer: number;
  correct: boolean;
  why: string;
};

function asReview(value: unknown): ReviewItem[] {
  if (Array.isArray(value)) return value as ReviewItem[];
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

type Dashboard = {
  kpis: {
    total_submissions: number;
    unique_staff_certified: number;
    overall_pass_rate: number;
    sg_pass_rate: number;
    my_pass_rate: number;
  };
  stores: { Singapore: Store[]; Malaysia: Store[] };
  brands: { slug: string; name: string }[];
  matrix: {
    country: string;
    store_code: string;
    store_name: string;
    brands: { slug: string; name: string; passed: number; attempts: number }[];
  }[];
  submissions: SubmissionRow[];
};

export function AdminApp() {
  const [authed, setAuthed] = useState(false);
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [tab, setTab] = useState<"results" | "import">("results");
  const [data, setData] = useState<Dashboard | null>(null);
  const [filters, setFilters] = useState({ brand: "", country: "", store: "", result: "", staff: "" });
  const [selected, setSelected] = useState<SubmissionRow | null>(null);
  const [importJson, setImportJson] = useState("");
  const [importStatus, setImportStatus] = useState("");
  const [mediaStatus, setMediaStatus] = useState("");

  const query = useMemo(() => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([k, v]) => {
      if (v) params.set(k, v);
    });
    return params.toString();
  }, [filters]);

  async function refresh() {
    const session = await fetch("/api/admin/session");
    if (!session.ok) {
      setAuthed(false);
      return;
    }
    setAuthed(true);
    const response = await fetch(`/api/admin/dashboard?${query}`);
    if (!response.ok) {
      setError("Could not load dashboard.");
      return;
    }
    setData(await response.json());
  }

  useEffect(() => {
    refresh().catch(() => setAuthed(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  async function login() {
    setError("");
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ password }),
    });
    const body = await response.json().catch(() => ({}));
    if (!response.ok) {
      setError(body.error || "Login failed.");
      return;
    }
    setPassword("");
    await refresh();
  }

  if (!authed) {
    return (
      <section className="card form-grid" style={{ maxWidth: 460 }}>
        <label>
          HQ admin password
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") login();
            }}
          />
        </label>
        {error ? <p className="error">{error}</p> : null}
        <button className="btn primary" type="button" onClick={login}>
          Unlock dashboard
        </button>
      </section>
    );
  }

  const stores = [
    ...(data?.stores.Singapore ?? []).map((s) => ({ ...s, country: "Singapore" })),
    ...(data?.stores.Malaysia ?? []).map((s) => ({ ...s, country: "Malaysia" })),
  ];

  return (
    <div>
      <div className="tabs">
        <button className={`btn ${tab === "results" ? "active" : ""}`} type="button" onClick={() => setTab("results")}>
          Results Dashboard
        </button>
        <button className={`btn ${tab === "import" ? "active" : ""}`} type="button" onClick={() => setTab("import")}>
          Brand & Quiz Manager
        </button>
        <button
          className="btn"
          type="button"
          onClick={async () => {
            await fetch("/api/admin/logout", { method: "POST" });
            setAuthed(false);
            setData(null);
          }}
        >
          Sign out
        </button>
      </div>

      {tab === "results" && data ? (
        <>
          <div className="kpi-grid">
            <article className="card kpi">
              <span className="muted">Total Submissions</span>
              <strong>{data.kpis.total_submissions}</strong>
            </article>
            <article className="card kpi">
              <span className="muted">Unique Staff Certified</span>
              <strong>{data.kpis.unique_staff_certified}</strong>
            </article>
            <article className="card kpi">
              <span className="muted">Overall Pass Rate</span>
              <strong>{data.kpis.overall_pass_rate}%</strong>
            </article>
            <article className="card kpi">
              <span className="muted">SG vs MY Pass Rate</span>
              <strong>
                {data.kpis.sg_pass_rate}% / {data.kpis.my_pass_rate}%
              </strong>
            </article>
          </div>

          <h2>Store × Brand Completion Matrix</h2>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Store</th>
                  {data.brands.map((brand) => (
                    <th key={brand.slug}>{brand.name}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.matrix.map((row) => (
                  <tr key={row.store_code}>
                    <td>
                      {row.store_code} · {row.store_name}
                      <div className="muted">{row.country}</div>
                    </td>
                    {row.brands.map((cell) => (
                      <td key={cell.slug}>
                        {cell.passed}/{cell.attempts}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>Submissions</h2>
          <div className="filters">
            <select value={filters.brand} onChange={(e) => setFilters({ ...filters, brand: e.target.value })}>
              <option value="">All brands</option>
              {data.brands.map((b) => (
                <option key={b.slug} value={b.slug}>
                  {b.name}
                </option>
              ))}
            </select>
            <select value={filters.country} onChange={(e) => setFilters({ ...filters, country: e.target.value })}>
              <option value="">All countries</option>
              <option value="Singapore">Singapore</option>
              <option value="Malaysia">Malaysia</option>
            </select>
            <select value={filters.store} onChange={(e) => setFilters({ ...filters, store: e.target.value })}>
              <option value="">All stores</option>
              {stores.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} · {s.name}
                </option>
              ))}
            </select>
            <select value={filters.result} onChange={(e) => setFilters({ ...filters, result: e.target.value })}>
              <option value="">All results</option>
              <option value="PASSED">PASSED</option>
              <option value="REVIEW & RETAKE">REVIEW & RETAKE</option>
            </select>
            <input
              placeholder="Search staff name"
              value={filters.staff}
              onChange={(e) => setFilters({ ...filters, staff: e.target.value })}
            />
          </div>
          <div className="actions">
            <a className="btn" href={`/api/admin/export/submissions?${query}`}>
              Export submissions CSV
            </a>
            <a className="btn" href="/api/admin/export/matrix">
              Export Store × Brand matrix CSV
            </a>
          </div>
          <div className="table-wrap" style={{ marginTop: 12 }}>
            <table>
              <thead>
                <tr>
                  <th>When (SGT)</th>
                  <th>Staff</th>
                  <th>Store</th>
                  <th>Brand</th>
                  <th>Score</th>
                  <th>Result</th>
                </tr>
              </thead>
              <tbody>
                {data.submissions.map((row) => (
                  <tr key={row.id} className="clickable" onClick={() => setSelected(row)}>
                    <td>{row.submitted_at_sgt}</td>
                    <td>
                      {row.staff_name}
                      <div className="muted">{row.staff_id}</div>
                    </td>
                    <td>
                      {row.store_code} {row.store_name}
                      <div className="muted">{row.country}</div>
                    </td>
                    <td>{row.brand_name}</td>
                    <td>
                      {row.score}/{row.total_questions} ({row.percentage}%)
                    </td>
                    <td>{row.result}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {selected ? (
            <section className="card" style={{ marginTop: 16 }}>
              <h3>
                {selected.staff_name} · {selected.brand_name}
              </h3>
              <p className="muted">
                {selected.submitted_at_sgt} · {selected.store_code} {selected.store_name}
              </p>
              <h4>Missed questions</h4>
              {asReview(selected.missed_json).length === 0 ? (
                <p className="ok">No missed questions.</p>
              ) : (
                asReview(selected.missed_json).map((item) => (
                  <article className="question" key={`miss-${item.index}`}>
                    <div className="eyebrow">
                      Q{item.index + 1}
                      {item.section ? ` · ${item.section}` : ""}
                    </div>
                    <p>{item.q}</p>
                    <p className="bad">
                      Staff answer: {item.selected == null ? "—" : item.options[item.selected]}
                    </p>
                    <p>Correct answer: {item.options[item.answer]}</p>
                    <p className="explain">{item.why}</p>
                  </article>
                ))
              )}
              <h4>All answers</h4>
              {asReview(selected.answers_json).map((item) => (
                <p key={`ans-${item.index}`} className={item.correct ? "ok" : "bad"}>
                  Q{item.index + 1}: {item.selected == null ? "—" : item.options[item.selected]}
                  {item.correct ? " · correct" : ` · expected ${item.options[item.answer]}`}
                </p>
              ))}
              <button
                className="btn danger"
                type="button"
                onClick={async () => {
                  await fetch(`/api/admin/submissions/${selected.id}`, { method: "DELETE" });
                  setSelected(null);
                  await refresh();
                }}
              >
                Delete test entry
              </button>
            </section>
          ) : null}
        </>
      ) : null}

      {tab === "import" && data ? (
        <section className="card form-grid">
          <h2>Export Quiz JSON</h2>
          <div className="actions">
            {data.brands.map((brand) => (
              <a className="btn" key={brand.slug} href={`/api/admin/brands/${brand.slug}/quiz`}>
                Export {brand.name}
              </a>
            ))}
            <a className="btn" href="/api/admin/brands/template">
              Download template
            </a>
          </div>
          <h2>Import / Update Brand & Quiz</h2>
          <label>
            Paste Brand/Quiz JSON
            <textarea rows={12} value={importJson} onChange={(e) => setImportJson(e.target.value)} />
          </label>
          <label>
            Or upload JSON file
            <input
              type="file"
              accept="application/json,.json"
              onChange={async (e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                setImportJson(await file.text());
              }}
            />
          </label>
          <button
            className="btn primary"
            type="button"
            onClick={async () => {
              setImportStatus("");
              try {
                const parsed = JSON.parse(importJson);
                const response = await fetch("/api/admin/brands/import", {
                  method: "POST",
                  headers: { "content-type": "application/json" },
                  body: JSON.stringify(parsed),
                });
                const body = await response.json();
                if (!response.ok) throw new Error(body.error || "Import failed.");
                setImportStatus(`Imported ${body.name} (${body.quiz_count} questions).`);
                await refresh();
              } catch (err) {
                setImportStatus(err instanceof Error ? err.message : "Import failed.");
              }
            }}
          >
            Validate & import
          </button>
          {importStatus ? <p className="muted">{importStatus}</p> : null}

          <h2>Upload slides, PDFs, or MP4 videos</h2>
          <form
            className="form-grid"
            onSubmit={async (event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const payload = new FormData(form);
              const response = await fetch("/api/admin/media", { method: "POST", body: payload });
              const body = await response.json();
              setMediaStatus(response.ok ? `Uploaded. ${body.url}` : body.error || "Upload failed.");
            }}
          >
            <label>
              Brand slug
              <input name="brand_slug" placeholder="chanel" required />
            </label>
            <label>
              Kind
              <select name="kind" defaultValue="slide">
                <option value="slide">Slide image</option>
                <option value="pdf">PDF</option>
                <option value="video">MP4 video</option>
              </select>
            </label>
            <label>
              File
              <input name="file" type="file" accept=".webp,.jpg,.jpeg,.png,.pdf,.mp4" required />
            </label>
            <button className="btn" type="submit">
              Upload media
            </button>
          </form>
          {mediaStatus ? <p className="muted">{mediaStatus}</p> : null}
        </section>
      ) : null}
    </div>
  );
}
