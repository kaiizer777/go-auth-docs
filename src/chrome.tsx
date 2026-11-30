"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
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
        l.section.toLowerCase().includes(q),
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
        className="w-full rounded-md border border-zinc-800 bg-zinc-900/70 px-3 py-1.5 text-sm text-zinc-200 placeholder:text-zinc-600 focus:border-emerald-500/30 focus:outline-none focus:ring-0"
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
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  return (
    <details className="border-b border-zinc-800/80 bg-zinc-950/60 lg:hidden">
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
