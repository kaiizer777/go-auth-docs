// Pure helpers behind the docs interactive UI (Code tabs, copy fallback,
// SidebarLink active state, SiteSearch matching).
//
// Dependency-free on purpose: no React, no DOM, no Next imports — so this
// module runs under `node --test` with zero new dependencies.

export type CopyOutcome = "copied" | "manual";

// Bounds the active tab index; an empty tab list always resolves to 0.
export function clampTabIndex(active: number, count: number): number {
  if (count <= 0) return 0;
  if (active < 0) return 0;
  return Math.min(active, count - 1);
}

// Clipboard.writeText rejects when the API is missing or permission is
// denied — map that to the manual-copy fallback instead of throwing.
export async function attemptCopy(
  write: () => Promise<void>,
): Promise<CopyOutcome> {
  try {
    await write();
    return "copied";
  } catch {
    return "manual";
  }
}

export interface SearchLink {
  label: string;
  section: string;
  href: string;
  blurb?: string;
}

// Case-insensitive match over label, section, and blurb; empty query matches
// nothing and output is capped so the dropdown stays bounded.
export function matchSearchLinks<T extends SearchLink>(
  links: readonly T[],
  rawQuery: string,
  limit = 8,
): T[] {
  const q = rawQuery.trim().toLowerCase();
  if (q === "") return [];
  return links
    .filter(
      (l) =>
        l.label.toLowerCase().includes(q) ||
        l.section.toLowerCase().includes(q) ||
        (l.blurb !== undefined && l.blurb.toLowerCase().includes(q)),
    )
    .slice(0, limit);
}

// Exact-match active rule shared by SidebarLink (mirrors SectionTabs/MobileNav).
export function isActivePath(pathname: string | null, href: string): boolean {
  return pathname === href;
}
