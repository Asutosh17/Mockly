export function LegalPage({ title, updated, children }: { title: string; updated: string; children: React.ReactNode }) {
  return (
    <div className="container-page flex justify-center py-14">
      <article className="w-full max-w-3xl">
        <h1 className="text-4xl font-bold">{title}</h1>
        <p className="mt-2 text-sm text-ink-muted">Last updated: {updated}</p>
        <div className="mt-8 space-y-5 leading-relaxed text-ink-soft [&_h2]:mt-10 [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:text-ink [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-ink">
          {children}
        </div>
      </article>
    </div>
  );
}

export const CONTACT_EMAIL = process.env.NEXT_PUBLIC_CONTACT_EMAIL || "[YOUR CONTACT EMAIL]";
// Fill these in before going live. Razorpay checks that they appear on your site.
export const LEGAL_NAME = process.env.NEXT_PUBLIC_LEGAL_NAME || "[YOUR LEGAL NAME / BUSINESS NAME]";
export const LEGAL_ADDRESS = process.env.NEXT_PUBLIC_LEGAL_ADDRESS || "[YOUR ADDRESS]";
