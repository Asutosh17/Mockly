import Link from "next/link";

export default function NotFound() {
  return (
    <div className="container-page flex flex-col items-center py-24 text-center">
      <p className="eyebrow">404</p>
      <h1 className="mt-3 text-4xl font-bold">We couldn&apos;t find that page.</h1>
      <Link href="/" className="btn-dark mt-8">Back to home</Link>
    </div>
  );
}
