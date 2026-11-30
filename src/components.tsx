"use client";

import { useId, useState } from "react";
import type { KeyboardEvent } from "react";
import { attemptCopy, clampTabIndex } from "@/lib/docs-ui";
import {
  activeSnippetTabs,
  resolveSnippetLang,
  resolveSnippetText,
  snippetCopyLabel,
} from "@/lib/snippet-ui";

export function PageHeader({
  kicker,
  title,
  lede,
}: {
  kicker: string;
  title: string;
  lede: string;
}) {
  return (
    <div className="mb-8">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-400">
        {kicker}
      </p>
      <h1 className="text-3xl font-bold tracking-tight text-zinc-50">
        {title}
      </h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-zinc-400">
        {lede}
      </p>
    </div>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-lg font-semibold tracking-tight text-zinc-100">
        {title}
      </h2>
      <div className="space-y-3 text-[15px] leading-relaxed text-zinc-400">
        {children}
      </div>
    </section>
  );
}

export interface CodeTab {
  label: string;
  code: string;
  lang?: string;
}

export function Code({
  code,
  lang,
  tabs,
}: {
  code?: string;
  lang?: string;
  tabs?: CodeTab[];
}) {
  const list = activeSnippetTabs(tabs);
  const [active, setActive] = useState(0);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "manual">("idle");
  const clamped = clampTabIndex(active, list?.length ?? 0);
  const tablistId = useId();
  const tabId = (i: number) => `${tablistId}-tab-${i}`;
  function onTabKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    if (list === undefined) return;
    let next: number | null = null;
    if (e.key === "ArrowRight") next = (clamped + 1) % list.length;
    else if (e.key === "ArrowLeft")
      next = (clamped - 1 + list.length) % list.length;
    else if (e.key === "Home") next = 0;
    else if (e.key === "End") next = list.length - 1;
    if (next === null) return;
    e.preventDefault();
    setActive(next);
    document.getElementById(tabId(next))?.focus();
  }
  const shownTab = list?.[clamped];
  const text = resolveSnippetText(shownTab?.code, code);
  const shownLang = resolveSnippetLang(shownTab?.lang, lang);
  async function copy() {
    // Clipboard API missing or denied: ask the user to copy manually.
    setCopyState(await attemptCopy(() => navigator.clipboard.writeText(text)));
    setTimeout(() => setCopyState("idle"), 1600);
  }
  return (
    <div
      data-snippet
      data-lang={shownLang}
      className="docs-snippet overflow-hidden rounded-lg border border-zinc-800 border-t-white/10 bg-gradient-to-b from-zinc-900/90 to-zinc-950/90 shadow-[0_2px_8px_rgba(0,0,0,0.35)]"
    >
      <div className="flex items-center justify-between gap-2 border-b border-zinc-800/70 px-4 py-1.5">
        {list !== undefined ? (
          <div
            role="tablist"
            aria-label="Code variants"
            onKeyDown={onTabKeyDown}
            className="flex min-w-0 items-center gap-1 overflow-x-auto"
          >
            {list.map((tab, i) => (
              <button
                key={`${tab.label}-${i}`}
                id={tabId(i)}
                type="button"
                role="tab"
                aria-selected={i === clamped}
                aria-controls={`${tablistId}-panel`}
                tabIndex={i === clamped ? 0 : -1}
                onClick={() => setActive(i)}
                className={`shrink-0 rounded px-2 py-1 font-mono text-[11px] transition-colors ${
                  i === clamped
                    ? "bg-zinc-800 text-emerald-300"
                    : "text-zinc-500 hover:bg-zinc-800/60 hover:text-zinc-300"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        ) : (
          <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            {shownLang}
          </span>
        )}
        {list !== undefined && (
          <span className="shrink-0 font-mono text-[11px] uppercase tracking-wider text-zinc-500">
            {shownLang}
          </span>
        )}
        <button
          type="button"
          onClick={copy}
          aria-label="Copy code to clipboard"
          aria-live="polite"
          className="ml-auto shrink-0 rounded px-2 py-1 font-mono text-[11px] text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-emerald-300"
        >
          {snippetCopyLabel(copyState)}
        </button>
      </div>
      <pre
        role={list !== undefined ? "tabpanel" : undefined}
        id={list !== undefined ? `${tablistId}-panel` : undefined}
        aria-labelledby={list !== undefined ? tabId(clamped) : undefined}
        tabIndex={list !== undefined ? 0 : undefined}
        className="overflow-x-auto p-4 text-[13px] leading-relaxed text-zinc-200"
      >
        <code>{text}</code>
      </pre>
    </div>
  );
}

export function KeyTable({ rows }: { rows: [string, string][] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-800">
      <table className="w-full text-left text-sm">
        <tbody>
          {rows.map(([key, value]) => (
            <tr key={key} className="border-b border-zinc-800/70 last:border-0">
              <td className="w-56 shrink-0 px-4 py-2.5 align-top font-mono text-[13px] text-emerald-300">
                {key}
              </td>
              <td className="px-4 py-2.5 text-zinc-400">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function EndpointTable({
  rows,
}: {
  rows: [method: string, path: string, notes: string][];
}) {
  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-800">
      <table className="w-full text-left text-sm">
        <tbody>
          {rows.map(([method, path, notes]) => (
            <tr
              key={`${method} ${path}`}
              className="border-b border-zinc-800/70 last:border-0"
            >
              <td className="whitespace-nowrap px-4 py-2.5 align-top font-mono text-[13px] font-semibold text-emerald-300">
                {method}
              </td>
              <td className="whitespace-nowrap px-4 py-2.5 align-top font-mono text-[13px] text-zinc-200">
                {path}
              </td>
              <td className="px-4 py-2.5 text-zinc-400">{notes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const CALLOUT_STYLES: Record<string, string> = {
  warning: "border-amber-400/30 bg-amber-400/5 text-amber-200/90",
  security: "border-red-400/30 bg-red-400/5 text-red-200/90",
  info: "border-emerald-400/30 bg-emerald-400/5 text-zinc-300",
};

export function Callout({
  variant = "info",
  title,
  children,
}: {
  variant?: "warning" | "security" | "info";
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div
      role="note"
      aria-label={title}
      className={`rounded-lg border px-4 py-3 text-sm leading-relaxed ${CALLOUT_STYLES[variant]}`}
    >
      <p className="mb-1 text-[13px] font-semibold">{title}</p>
      <div className="space-y-2">{children}</div>
    </div>
  );
}
