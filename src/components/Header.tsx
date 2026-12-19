import Link from "next/link";

export function Header() {
  return (
    <header className="site-header">
      <div className="shell header-inner">
        <Link href="/" className="brand-lockup" style={{ textDecoration: "none", color: "inherit" }}>
          <span className="eyebrow">Better Vision Group</span>
          <strong>Staff Training Atelier</strong>
        </Link>
        <nav className="nav-links">
          <Link href="/">Training Hub</Link>
          <Link href="/admin">HQ Dashboard</Link>
        </nav>
      </div>
    </header>
  );
}
