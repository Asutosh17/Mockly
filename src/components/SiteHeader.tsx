import Link from "next/link";
import { Logo } from "@/components/Logo";
import { getCurrentProfile } from "@/lib/auth";
import { signOut } from "@/app/actions/auth";

export async function SiteHeader() {
  const profile = await getCurrentProfile();

  return (
    <header className="border-b border-line bg-paper/90 backdrop-blur">
      <div className="container-page flex flex-wrap items-center justify-between gap-4 py-4">
        <Logo />
        <nav className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[15px] font-medium">
          <Link href="/interviewers" className="hover:text-brand">Find an interviewer</Link>
          <Link href="/#how" className="hover:text-brand">How it works</Link>
          <Link href="/become-an-interviewer" className="hover:text-brand">Become an interviewer</Link>
        </nav>
        <div className="flex items-center gap-2">
          {profile ? (
            <>
              {profile.role === "admin" && (
                <Link href="/admin" className="btn-ghost btn-sm">Admin</Link>
              )}
              {(profile.role === "interviewer" || profile.role === "admin") && (
                <Link href="/interviewer" className="btn-ghost btn-sm">Interviewer</Link>
              )}
              <Link href="/dashboard" className="btn-dark btn-sm">My interviews</Link>
              <form action={signOut}>
                <button className="btn-ghost btn-sm" type="submit">Log out</button>
              </form>
            </>
          ) : (
            <>
              <Link href="/login" className="btn-ghost btn-sm">Log in</Link>
              <Link href="/interviewers" className="btn-dark btn-sm">Book a mock</Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
