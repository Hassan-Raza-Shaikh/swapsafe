import Link from "next/link";

export default function NotFound() {
  return (
    <div className="card card-blush overflow-hidden p-8">
      <div className="stripes pointer-events-none absolute inset-0 opacity-60" />
      <div className="relative">
        <div className="eyebrow">404</div>
        <h1 className="anton mt-1 text-5xl leading-none">Nothing here. Not even a used gift card.</h1>
        <p className="mt-3 max-w-md font-semibold">This link doesn&apos;t point to a SwapSafe page. The listings are a click away.</p>
        <Link href="/#listings" className="btn btn-primary mt-5">See the listings →</Link>
      </div>
    </div>
  );
}
