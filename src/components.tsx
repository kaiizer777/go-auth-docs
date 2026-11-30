"use client";

import { useState } from "react";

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

export function Code({ code, lang }: { code: string; lang?: string }) {
  const [copyState, setCopyState] = useState<"idle" | "copied" | "manual">("idle");
  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopyState("copied");
    } catch {
      // Clipboard API unavailable: ask the user to copy manually.
      setCopyState("manual");
    }
    setTimeout(() => setCopyState("idle"), 1600);
  }
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-800 bg-zinc-900/70">
      <div className="flex items-center justify-between border-b border-zinc-800/70 px-4 py-1.5">
        <span className="font-mono text-[11px] uppercase tracking-wider text-zinc-600">
          {lang ?? "go"}
        </span>
        <button
          type="button"
          onClick={copy}
          aria-label="Copy code to clipboard"
          className="rounded px-2 py-1 font-mono text-[11px] text-zinc-500 transition-colors hover:bg-zinc-800 hover:text-emerald-300"
        >
          {copyState === "copied" ? "Copied ✓" : copyState === "manual" ? "Select + copy manually" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed text-zinc-200">
        <code>{code}</code>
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
