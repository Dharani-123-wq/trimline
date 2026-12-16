import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";

const site = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: "Trimline: find the cheaper LLM that does your job",
  description:
    "Describe your LLM workload and get a free cost audit: cheaper models that meet your quality bar, caching, batch and routing savings. No login.",
  openGraph: { type: "website", siteName: "Trimline", title: "Trimline: free LLM cost audit" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#f6f2e9", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
          Skip to content
        </a>
        <header className="mx-auto flex max-w-5xl items-center justify-between px-5 py-5">
          <Link href="/" className="font-display text-2xl font-bold tracking-tight">
            Trimline<span className="text-save">.</span>
          </Link>
          <nav aria-label="Main" className="flex items-center gap-5 text-sm font-medium text-muted">
            <Link href="/methodology" className="underline-offset-4 hover:text-ink hover:underline">
              Methodology
            </Link>
            <span className="hidden sm:inline">
              by <strong className="text-ink">Meterline</strong>
            </span>
          </nav>
        </header>
        <main id="main">{children}</main>
        <footer className="mx-auto mt-24 max-w-5xl border-t border-rule px-5 py-8 text-sm text-muted">
          <p>
            Trimline is a free tool by Meterline. Meterline is a fictional company created for a hiring assignment. Prices come from each
            provider&apos;s official pricing page and were last checked 2026-12-16; confirm before committing spend.
          </p>
        </footer>
      </body>
    </html>
  );
}
