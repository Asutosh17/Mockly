import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t border-line">
      <div className="container-page flex flex-wrap items-center justify-between gap-6 py-10 text-sm text-ink-muted">
        <span className="font-display text-lg font-bold text-ink">Mockly</span>
        <nav className="flex flex-wrap gap-6">
          <Link href="/interviewers" className="hover:text-ink">Interviewers</Link>
          <Link href="/become-an-interviewer" className="hover:text-ink">Become an interviewer</Link>
          <Link href="/contact" className="hover:text-ink">Contact</Link>
          <Link href="/terms" className="hover:text-ink">Terms</Link>
          <Link href="/privacy" className="hover:text-ink">Privacy</Link>
          <Link href="/refund-policy" className="hover:text-ink">Refunds &amp; cancellations</Link>
        </nav>
        <span>© {new Date().getFullYear()} Mockly</span>
      </div>
    </footer>
  );
}
