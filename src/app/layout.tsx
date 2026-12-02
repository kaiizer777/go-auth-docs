import type { Metadata } from "next";
import Link from "next/link";
import {
  Breadcrumbs,
  HeaderActions,
  MobileNav,
  OnThisPage,
  Pager,
  Sidebar,
  SiteSearch,
} from "@/chrome";
import "./globals.css";

export const metadata: Metadata = {
  title: "GO-Auth docs",
  description:
    "Dark premium reference for the GO-Auth Go authentication library.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-[#060607] font-sans text-zinc-100 antialiased">
        <header className="sticky top-0 z-20 border-b border-white/[0.08] bg-[#09090b]/80 shadow-[0_1px_0_rgba(255,255,255,0.03)] backdrop-blur-md">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4 sm:px-5">
            <Link
              href="/"
              className="group flex shrink-0 items-center gap-2.5 rounded-md py-1 pr-1 transition-colors"
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-md border border-emerald-400/25 border-t-emerald-300/40 bg-emerald-500/10 text-emerald-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)] transition-colors group-hover:border-emerald-400/40 group-hover:bg-emerald-500/15">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 16 16"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="h-3.5 w-3.5"
                >
                  <path d="M8 2.25 13 4.2v3.6c0 3.05-2.1 5.3-5 6.05-2.9-.75-5-3-5-6.05V4.2L8 2.25Z" />
                  <path d="M6.25 8.1 7.5 9.35l2.5-2.6" />
                </svg>
              </span>
              <span className="text-sm font-semibold tracking-tight text-zinc-100">
                GO-Auth{" "}
                <span className="hidden font-normal text-zinc-500 sm:inline">
                  Docs
                </span>
              </span>
            </Link>
            <SiteSearch />
            <HeaderActions />
          </div>
        </header>
        <MobileNav />
        <div className="mx-auto flex max-w-7xl">
          <Sidebar />
          <main className="min-w-0 flex-1 px-5 py-10 sm:px-10">
            <Breadcrumbs />
            {children}
            <Pager />
            <footer className="mt-12 flex flex-wrap items-baseline justify-between gap-2 border-t border-white/8 pt-6 text-xs text-zinc-600">
              <span>
                GO-Auth docs for{" "}
                <code className="font-mono text-zinc-500">
                  github.com/kaiizer777/go-auth
                </code>
              </span>
            </footer>
          </main>
          <OnThisPage />
        </div>
      </body>
    </html>
  );
}
