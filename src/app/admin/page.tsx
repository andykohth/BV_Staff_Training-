import { AdminApp } from "@/components/AdminApp";

export const dynamic = "force-dynamic";

export default function AdminPage() {
  return (
    <div className="shell deck-wrap">
      <div className="eyebrow">Managers & HQ</div>
      <h1 className="page-title">Results & quiz manager</h1>
      <p className="lede">
        Review certification attempts, export CSVs, and import updated brand quizzes. Staff training pages
        stay open without this password.
      </p>
      <AdminApp />
    </div>
  );
}
