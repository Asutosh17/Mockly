import Link from "next/link";

export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2.5 font-display text-2xl font-bold">
      <span className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-brand">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M4 18V6l8 8 8-8v12" />
        </svg>
      </span>
      Mockly
    </Link>
  );
}
