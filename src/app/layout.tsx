import type { Metadata } from "next";
import Link from "next/link";
import { NAV_SECTIONS } from "@/nav";
import { Breadcrumbs, MobileNav, Pager, SiteSearch } from "@/chrome";
import "./globals.css";

export const metadata: Metadata = {
  title: "GO-Auth docs",
  description:
    "Dark premium reference for the GO-Auth Go authentication library.",
};

function Sidebar() {
  return (
    <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-64 shrink-0 overflow-y-auto overscroll-contain border-r border-white/8 bg-[#060607] [scrollbar-gutter:stable] lg:block">
      <nav className="px-5 py-8">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="mb-7 last:mb-0">
            <p className="mb-2 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-500">
              {section.title}
            </p>
            <ul className="space-y-1">
              {section.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="block rounded-md px-2.5 py-1.5 text-sm text-zinc-400 transition-colors hover:bg-white/5 hover:text-emerald-300"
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
      <body className="min-h-screen bg-[#060607] font-sans text-zinc-100 antialiased">
        <header className="sticky top-0 z-10 border-b border-white/8 bg-[#060607]/90 backdrop-blur">
          <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-5">
            <Link href="/" className="flex items-center gap-2.5">
              <span className="hidden text-sm font-semibold tracking-tight min-[380px]:inline">
                GO-Auth <span className="font-normal text-zinc-500">Documentation</span>
              </span>
            </Link>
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
            <footer className="mt-12 flex flex-wrap items-baseline justify-between gap-2 border-t border-white/8 pt-6 text-xs text-zinc-600">
              <span>
                GO-Auth docs for{" "}
                <code className="font-mono text-zinc-500">
                  github.com/kaiizer777/go-auth
                </code>
              </span>
              <span className="font-mono text-[11px] uppercase tracking-[0.12em]">
                near-black · no light mode
              </span>
            </footer>
          </main>
        </div>
      </body>
    </html>
  );
}
