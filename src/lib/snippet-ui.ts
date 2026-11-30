// Pure presentation helpers behind the Code snippet block.
//
// Dependency-free on purpose: no React, no DOM, no Next imports — so this
// module runs under `node --test` with zero new dependencies.

export type SnippetCopyState = "idle" | "copied" | "manual";

export interface SnippetTabInput {
  label: string;
  code: string;
  lang?: string;
}

// Empty tab lists behave as no tabs; preserves prior Code behavior.
export function activeSnippetTabs<T extends SnippetTabInput>(
  tabs: readonly T[] | undefined,
): readonly T[] | undefined {
  return tabs !== undefined && tabs.length > 0 ? tabs : undefined;
}

// First non-blank language wins: active tab, then block, then fallback.
export function resolveSnippetLang(
  tabLang: string | undefined,
  blockLang: string | undefined,
  fallback = "go",
): string {
  if (tabLang !== undefined && tabLang.trim() !== "") return tabLang;
  if (blockLang !== undefined && blockLang.trim() !== "") return blockLang;
  return fallback;
}

// Active tab code wins; single-snippet blocks fall back to `code`.
export function resolveSnippetText(
  tabCode: string | undefined,
  code: string | undefined,
): string {
  return tabCode ?? code ?? "";
}

// User-facing copy button labels; matches the Code contract.
export function snippetCopyLabel(state: SnippetCopyState): string {
  if (state === "copied") return "Copied ✓";
  if (state === "manual") return "Select + copy manually";
  return "Copy";
}
