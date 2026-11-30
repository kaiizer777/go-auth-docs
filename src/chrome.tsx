"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import type { ReactNode } from "react";
import { NAV_SECTIONS } from "@/nav";

const FLAT_LINKS = NAV_SECTIONS.flatMap((s) =>
  s.links.map((l) => ({ ...l, section: s.title })),
);

export function SiteSearch() {
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const results = useMemo(() => {
    if (!q) return [];
    return FLAT_LINKS.filter(
      (l) =>
        l.label.toLowerCase().includes(q) ||
        l.section.toLowerCase().includes(q) ||
        (l.blurb !== undefined && l.blurb.toLowerCase().includes(q)),
    ).slice(0, 8);
  }, [q]);
  return (
    <div className="relative ml-auto w-64 max-w-[60vw] sm:w-[35rem]">
      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        type="search"
        placeholder="Search sections…"
        aria-label="Search sections"
        className="w-full rounded-md border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-emerald-500/10 focus:outline-none focus:ring-0 focus:shadow-none"
      />
      {q && (
        <ul className="absolute right-0 top-full z-20 mt-2 w-64 rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 shadow-xl shadow-black/50">
          {results.length === 0 && (
            <li className="px-3 py-2 text-sm text-zinc-500">
              No matches for “{query.trim()}”.
            </li>
          )}
          {results.map((r) => (
            <li key={r.href}>
              <Link
                href={r.href}
                onClick={() => setQuery("")}
                className="block rounded-md px-3 py-2 text-sm text-zinc-300 hover:bg-zinc-800 hover:text-emerald-300"
              >
                <span className="block text-[11px] uppercase tracking-wide text-zinc-600">
                  {r.section}
                </span>
                {r.label}
                {r.blurb !== undefined && (
                  <span className="mt-0.5 block text-xs leading-relaxed text-zinc-500">
                    {r.blurb}
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function SectionTabs() {
  const pathname = usePathname();
  const section = useMemo(
    () => NAV_SECTIONS.find((s) => s.links.some((l) => l.href === pathname)),
    [pathname],
  );
  if (!section) return null;
  return (
    <div className="sticky top-14 z-[5] border-b border-white/8 bg-[#060607]/90 backdrop-blur">
      <nav
        aria-label={`${section.title} pages`}
        className="mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-5 py-2"
      >
        <span className="mr-2 hidden shrink-0 font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-zinc-600 sm:inline">
          {section.title}
        </span>
        {section.links.map((link) => {
          const active = link.href === pathname;
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`shrink-0 rounded-[7px] border px-3 py-1.5 text-[13px] font-medium transition-[border-color,box-shadow,color] duration-150 ease-out ${
                active
                  ? "border-t-emerald-200/60 border-l border-l-emerald-500/50 border-r border-r-emerald-500/50 border-b border-b-emerald-800 bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-600 text-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_2px_6px_rgba(0,0,0,0.35)]"
                  : "border-white/8 bg-gradient-to-b from-zinc-700 to-zinc-800 text-zinc-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_1px_3px_rgba(0,0,0,0.2)] hover:border-t-white/18 hover:text-zinc-100"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}

export function SidebarLink({ href, children }: { href: string; children: ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href;
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`block rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-white/5 hover:text-emerald-300 ${
        active ? "bg-white/5 text-emerald-300" : "text-zinc-400"
      }`}
    >
      {children}
    </Link>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  return (
    // Remount per route so the disclosure closes on navigate.
    <details key={pathname} className="border-b border-zinc-800/80 bg-zinc-950/60 lg:hidden">
      <summary className="cursor-pointer list-none px-5 py-3 text-sm font-medium text-zinc-300 marker:hidden hover:text-emerald-300">
        Browse sections
      </summary>
      <nav aria-label="Mobile" className="max-h-80 overflow-y-auto px-5 pb-5">
        {NAV_SECTIONS.map((section) => (
          <div key={section.title} className="mb-4">
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.14em] text-zinc-500">
              {section.title}
            </p>
            <ul className="space-y-0.5">
              {section.links.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    aria-current={pathname === link.href ? "page" : undefined}
                    className={`block rounded-md px-2.5 py-1.5 text-sm transition-colors hover:bg-zinc-900 hover:text-emerald-300 ${
                      pathname === link.href
                        ? "text-emerald-300"
                        : "text-zinc-400"
                    }`}
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
    </details>
  );
}

export function Breadcrumbs() {
  const pathname = usePathname();
  const trail = useMemo(() => {
    for (const section of NAV_SECTIONS) {
      const link = section.links.find((l) => l.href === pathname);
      if (link) return [section.title, link.label];
    }
    return null;
  }, [pathname]);
  if (!trail) return null;
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-xs text-zinc-500">
      <Link href="/" className="hover:text-emerald-300">
        Documentation
      </Link>
      <span aria-hidden="true" className="mx-1.5 text-zinc-700">
        /
      </span>
      <span>{trail[0]}</span>
      <span aria-hidden="true" className="mx-1.5 text-zinc-700">
        /
      </span>
      <span aria-current="page" className="text-zinc-300">
        {trail[1]}
      </span>
    </nav>
  );
}

export function Pager() {
  const pathname = usePathname();
  const idx = FLAT_LINKS.findIndex((l) => l.href === pathname);
  if (idx === -1) return null;
  const prev = idx > 0 ? FLAT_LINKS[idx - 1] : null;
  const next = idx < FLAT_LINKS.length - 1 ? FLAT_LINKS[idx + 1] : null;
  return (
    <nav
      aria-label="Page navigation"
      className="mt-12 flex items-center justify-between gap-4 border-t border-zinc-800/80 pt-6"
    >
      <div className="min-w-0 flex-1">
        {prev && (
          <Link
            href={prev.href}
            className="group block rounded-lg border border-zinc-800 px-4 py-3 hover:border-emerald-400/40"
          >
            <span className="block text-[11px] uppercase tracking-wide text-zinc-600">
              Previous
            </span>
            <span className="block truncate text-sm font-medium text-zinc-200 group-hover:text-emerald-300">
              ← {prev.label}
            </span>
          </Link>
        )}
      </div>
      <div className="min-w-0 flex-1 text-right">
        {next && (
          <Link
            href={next.href}
            className="group block rounded-lg border border-zinc-800 px-4 py-3 hover:border-emerald-400/40"
          >
            <span className="block text-[11px] uppercase tracking-wide text-zinc-600">
              Next
            </span>
            <span className="block truncate text-sm font-medium text-zinc-200 group-hover:text-emerald-300">
              {next.label} →
            </span>
          </Link>
        )}
      </div>
    </nav>
  );
}
