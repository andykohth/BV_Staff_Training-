import Link from "next/link";
import { notFound } from "next/navigation";
import { QuizForm } from "@/components/QuizForm";
import { getBrand, getStores, publicQuiz } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function QuizPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const brand = await getBrand(slug);
  if (!brand) notFound();
  const stores = await getStores();

  return (
    <div className="shell deck-wrap">
      <div className="eyebrow">Certification · pass mark 80%</div>
      <h1 className="page-title">{brand.name} quiz</h1>
      <p className="lede">
        Enter your staff details, answer all {brand.quiz.length} questions, then submit. Results are stored
        for HQ review with a Singapore timestamp.
      </p>
      <div className="actions" style={{ marginBottom: 18 }}>
        <Link className="btn" href={`/brands/${brand.slug}`}>
          Back to Training Deck
        </Link>
      </div>
      <QuizForm slug={brand.slug} brandName={brand.name} questions={publicQuiz(brand)} stores={stores} />
    </div>
  );
}
