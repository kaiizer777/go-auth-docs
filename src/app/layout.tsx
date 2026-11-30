import type { Metadata } from "next";
import Link from "next/link";
import { NAV_SECTIONS } from "@/nav";
import { Breadcrumbs, MobileNav, Pager, SiteSearch } from "@/chrome";
import "./globals.css";

export const metadata: Metadata = {
  title: "go-auth docs",
  description:
    "Dark premium reference for the go-auth Go authentication library (V1).",
};

function Sidebar() {
  return (
    <aside className="hidden w-64 shrink-0 border-r border-zinc-800/80 bg-zinc-950/60 lg:block">
      <nav className="sticky top-0 max-h-screen overflow-y-auto px-5 py-8">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="mb-7">
            <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              {section.title}
            </p>
            <ul className="space-y-1">
              {section.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="block rounded-md px-2.5 py-1.5 text-sm text-zinc-400 transition-colors hover:bg-zinc-900 hover:text-emerald-300"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </aside>
  );
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-zinc-950 text-zinc-100 antialiased">
        <header className="sticky top-0 z-10 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="flex h-7 w-7 items-center justify-center rounded-md bg-emerald-400 text-sm font-black text-zinc-950">
                G
              </span>
              <span className="hidden text-sm font-semibold tracking-tight min-[380px]:inline">
                go-auth <span className="text-zinc-500">docs</span>
              </span>
            </Link>
            <span className="rounded-full border border-emerald-400/30 bg-emerald-400/10 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
              V1
            </span>
            <span className="mr-4 hidden text-xs text-zinc-500 md:block">
              Dark-only premium reference
            </span>
            <SiteSearch />
          </div>
        </header>
        <MobileNav />
        <div className="mx-auto flex max-w-6xl">
          <Sidebar />
          <main className="min-w-0 flex-1 px-5 py-10 sm:px-10">
            <Breadcrumbs />
            {children}
            <Pager />
            <footer className="mt-10 border-t border-zinc-800/60 pt-6 text-xs text-zinc-600">
              go-auth V1 docs — dark-only reference for{" "}
              <code className="font-mono text-zinc-500">
                github.com/kaiizer777/go-auth
              </code>
              .
            </footer>
          </main>
        </div>
      </body>
    </html>
  );
}
