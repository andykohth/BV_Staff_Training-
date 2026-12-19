"use client";

import { useMemo, useState } from "react";
import type { Country, PublicQuizQuestion, Store } from "@/lib/types";

type ReviewItem = {
  index: number;
  section: string;
  q: string;
  options: string[];
  selected: number | null;
  answer: number;
  correct: boolean;
  why: string;
};

type SubmitResult = {
  id: string;
  submitted_at_sgt: string;
  staff_name: string;
  staff_id: string | null;
  country: string;
  store_code: string;
  store_name: string;
  brand_name: string;
  score: number;
  total_questions: number;
  percentage: number;
  result: string;
  review: ReviewItem[];
};

export function QuizForm({
  slug,
  brandName,
  questions,
  stores,
}: {
  slug: string;
  brandName: string;
  questions: PublicQuizQuestion[];
  stores: { Singapore: Store[]; Malaysia: Store[] };
}) {
  const [staffName, setStaffName] = useState("");
  const [staffId, setStaffId] = useState("");
  const [country, setCountry] = useState<Country | "">("");
  const [storeCode, setStoreCode] = useState("");
  const [answers, setAnswers] = useState<(number | null)[]>(() => questions.map(() => null));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SubmitResult | null>(null);

  const countryStores = country ? stores[country] : [];
  const answered = answers.filter((a) => a !== null).length;
  const progress = questions.length ? Math.round((answered / questions.length) * 100) : 0;

  const copyText = useMemo(() => {
    if (!result) return "";
    return [
      `Better Vision Certification`,
      `${result.brand_name}: ${result.result}`,
      `${result.staff_name} · ${result.store_code} ${result.store_name} · ${result.country}`,
      `Score ${result.score}/${result.total_questions} (${result.percentage}%)`,
      result.submitted_at_sgt,
    ].join("\n");
  }, [result]);

  async function submit() {
    setError("");
    if (!staffName.trim()) return setError("Staff Full Name is required.");
    if (!country) return setError("Select Singapore or Malaysia.");
    if (!storeCode) return setError("Select your open Better Vision store.");
    if (answers.some((a) => a === null)) return setError("Answer every question before submitting.");
    setBusy(true);
    try {
      const response = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          brand_slug: slug,
          staff_name: staffName.trim(),
          staff_id: staffId.trim() || null,
          country,
          store_code: storeCode,
          answers,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Submission failed.");
      setResult(data);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Submission failed.");
    } finally {
      setBusy(false);
    }
  }

  if (result) {
    const passed = result.result === "PASSED";
    return (
      <div>
        <div className={`banner ${passed ? "pass" : "fail"}`}>
          <div className="eyebrow">Certificate</div>
          <h2 className="page-title" style={{ fontSize: "2rem" }}>
            {passed ? "PASSED" : "REVIEW & RETAKE"}
          </h2>
          <p>
            {result.staff_name} · {result.brand_name}
          </p>
          <p>
            {result.store_code} {result.store_name} · {result.country}
          </p>
          <p>
            Score {result.score}/{result.total_questions} ({result.percentage}%) · {result.submitted_at_sgt}
          </p>
        </div>
        <div className="actions">
          <button
            className="btn primary"
            type="button"
            onClick={() => {
              setResult(null);
              setAnswers(questions.map(() => null));
            }}
          >
            Retake Test
          </button>
          <button
            className="btn"
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(copyText).catch(() => undefined);
            }}
          >
            Copy Result
          </button>
        </div>
        {result.review.map((item) => (
          <article className="question" key={item.index}>
            <div className="eyebrow">
              Q{item.index + 1} · {item.section}
            </div>
            <h3>{item.q}</h3>
            <p className={item.correct ? "ok" : "bad"}>
              Your answer: {item.selected == null ? "—" : item.options[item.selected]}
            </p>
            {!item.correct ? <p>Correct answer: {item.options[item.answer]}</p> : null}
            <p className="explain">{item.why}</p>
          </article>
        ))}
      </div>
    );
  }

  return (
    <div>
      <div className="progress">
        <strong>
          {answered} of {questions.length} answered
        </strong>
        <div className="progress-bar">
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>
      <section className="card form-grid">
        <label>
          Staff Full Name *
          <input value={staffName} onChange={(e) => setStaffName(e.target.value)} required />
        </label>
        <label>
          Staff ID / Email
          <input value={staffId} onChange={(e) => setStaffId(e.target.value)} />
        </label>
        <label>
          Country *
          <select
            value={country}
            onChange={(e) => {
              setCountry(e.target.value as Country | "");
              setStoreCode("");
            }}
          >
            <option value="">Select country</option>
            <option value="Singapore">Singapore</option>
            <option value="Malaysia">Malaysia</option>
          </select>
        </label>
        <label>
          Store *
          <select value={storeCode} onChange={(e) => setStoreCode(e.target.value)} disabled={!country}>
            <option value="">Select open store</option>
            {countryStores.map((store) => (
              <option key={store.code} value={store.code}>
                {store.code} · {store.name}
              </option>
            ))}
          </select>
        </label>
      </section>
      {questions.map((question, qi) => (
        <article className="question" key={qi}>
          <div className="eyebrow">
            Question {qi + 1} · {question.section}
          </div>
          <h3>{question.q}</h3>
          {question.options.map((option, oi) => (
            <label className="option" key={oi}>
              <input
                type="radio"
                name={`q-${qi}`}
                checked={answers[qi] === oi}
                onChange={() =>
                  setAnswers((prev) => {
                    const next = [...prev];
                    next[qi] = oi;
                    return next;
                  })
                }
              />
              <span>{option}</span>
            </label>
          ))}
        </article>
      ))}
      {error ? <p className="error">{error}</p> : null}
      <button className="btn primary" type="button" disabled={busy} onClick={submit}>
        {busy ? "Submitting…" : "Submit Certification Test"}
      </button>
    </div>
  );
}
