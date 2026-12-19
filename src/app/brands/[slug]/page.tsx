import Link from "next/link";
import { notFound } from "next/navigation";
import { SlideDeck } from "@/components/SlideDeck";
import { VideoPlayer } from "@/components/VideoPlayer";
import { getBrand } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function BrandTrainingPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const brand = await getBrand(slug);
  if (!brand) notFound();

  return (
    <div className="shell deck-wrap">
      <div className="eyebrow">{brand.availability}</div>
      <h1 className="page-title">{brand.name}</h1>
      <p className="lede">{brand.subtitle}</p>
      <p className="meta">{brand.stores}</p>
      <div className="price-row">
        <div className="price-chip">
          <span>Singapore RSP</span>
          {brand.sg_rsp}
        </div>
        <div className="price-chip">
          <span>Malaysia RSP</span>
          {brand.my_rsp}
        </div>
      </div>
      <div className="actions">
        <Link className="btn primary" href={`/brands/${brand.slug}/quiz`}>
          Take Certification Quiz
        </Link>
        <Link className="btn" href="/">
          Back to Training Hub
        </Link>
      </div>

      <h2 className="page-title" style={{ fontSize: "1.8rem", marginTop: 28 }}>
        Training deck
      </h2>
      <SlideDeck slides={brand.slides} brandName={brand.name} />

      <h2 className="page-title" style={{ fontSize: "1.8rem" }}>
        Campaign films
      </h2>
      <VideoPlayer videos={brand.videos} brandName={brand.name} />
    </div>
  );
}
