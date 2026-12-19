import Link from "next/link";
import { brandSummary, getBrands } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const brands = await getBrands();
  return (
    <div className="shell">
      <section className="hero">
        <div className="eyebrow">Singapore & Malaysia · Open stores only</div>
        <h1>Luxury eyewear training, ready for the floor.</h1>
        <p className="lede">
          Study each maison’s deck and campaign films, then sit the 12-question certification.
          Singapore prices stay in S$ and Malaysia prices stay in RM. Internal cost prices are never shown.
        </p>
      </section>
      <section className="grid">
        {brands.map((brand) => {
          const summary = brandSummary(brand);
          return (
            <article className="card" key={brand.slug}>
              <span className="badge">{summary.availability}</span>
              <h2>{summary.name}</h2>
              <p className="meta">{summary.subtitle}</p>
              <p className="meta">{summary.stores}</p>
              <p className="meta">{summary.skus_summary}</p>
              <div className="price-row">
                <div className="price-chip">
                  <span>Singapore RSP</span>
                  {summary.sg_rsp}
                </div>
                <div className="price-chip">
                  <span>Malaysia RSP</span>
                  {summary.my_rsp}
                </div>
              </div>
              <p className="meta">
                {summary.slide_count} slides · {summary.video_count} campaign film
                {summary.video_count === 1 ? "" : "s"} · {summary.quiz_count} quiz questions
              </p>
              <div className="actions">
                <Link className="btn primary" href={`/brands/${brand.slug}`}>
                  Open Training Deck
                </Link>
                <Link className="btn" href={`/brands/${brand.slug}/quiz`}>
                  Take Certification Quiz
                </Link>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
