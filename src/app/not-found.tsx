import Link from "next/link";

export default function NotFound() {
  return (
    <div className="shell deck-wrap">
      <h1 className="page-title">Page not found</h1>
      <p className="lede">That training page is not in the current catalogue.</p>
      <Link className="btn primary" href="/">
        Back to Training Hub
      </Link>
    </div>
  );
}
