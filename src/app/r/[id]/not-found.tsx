import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-2xl px-5 py-20">
      <h1 className="font-display text-4xl font-bold">That report doesn&apos;t exist</h1>
      <p className="mt-3 text-muted">The link may be mistyped. Reports are created when you run an audit.</p>
      <Link href="/" className="btn btn-primary mt-6">Run an audit</Link>
    </div>
  );
}
