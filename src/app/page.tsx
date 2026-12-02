import Link from "next/link";
import { Code } from "@/components";

const CARDS = [
  {
    href: "/docs/core-auth",
    index: "01",
    title: "Email + password auth",
    body: "Argon2id hashing, ASVS L1 password policy, 3,000-entry blocklist, anti-enumeration.",
  },
  {
    href: "/docs/sessions",
    index: "02",
    title: "Sessions",
    body: "128-bit IDs, SHA-256 at rest, cookie + bearer transports, idle and absolute timeouts.",
  },
  {
    href: "/docs/security",
    index: "03",
    title: "Security baseline",
    body: "Headers, Double Submit CSRF, rate limits, zero-leak slog audit logging.",
  },
  {
    href: "/docs/oauth",
    index: "04",
    title: "OAuth login",
    body: "Google, GitHub, Apple, Microsoft, X, Facebook, Discord with PKCE, state defense, verified-email linking.",
  },
  {
    href: "/docs/totp",
    index: "05",
    title: "TOTP / 2FA",
    body: "RFC 6238 codes, AES-256-GCM secrets, Argon2id backup codes, challenge tokens.",
  },
  {
    href: "/docs/database",
    index: "06",
    title: "Databases",
    body: "PostgreSQL reference, MySQL 8, MongoDB 6 adapters behind one db.Store.",
  },
];

const STATS: [value: string, label: string][] = [
  ["07", "OAuth providers"],
  ["128-bit", "Session IDs"],
  ["ASVS L1", "Password baseline"],
  ["03", "Database adapters"],
];

export default function Home() {
  return (
    <div>
      <p className="mb-3 font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-emerald-400">
        GO-Auth · Go reference
      </p>
      <h1 className="max-w-3xl text-[clamp(2.5rem,1.8rem+3vw,4rem)] font-bold leading-[1.05] tracking-[-0.02em] text-zinc-50">
        robust authentication library for GO
      </h1>
      <div className="mt-7 flex flex-wrap gap-3">
        <Link
          href="/docs/quickstart"
          className="rounded-[7px] border-b border-b-emerald-800 border-l border-l-emerald-500/50 border-r border-r-emerald-500/50 border-t border-t-emerald-200/60 bg-gradient-to-b from-emerald-400 via-emerald-500 to-emerald-600 px-4 py-2 text-sm font-semibold text-zinc-950 shadow-[inset_0_1px_0_rgba(255,255,255,0.35),0_2px_6px_rgba(0,0,0,0.35)] transition-[box-shadow,border-color] duration-150 ease-out hover:border-t-emerald-200/70 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.4),0_3px_8px_rgba(0,0,0,0.35)] active:translate-y-[0.5px] active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.35)]"
        >
          Get started
        </Link>
        <Link
          href="/docs/endpoints"
          className="rounded-[7px] border-b border-b-black/40 border-l border-l-white/6 border-r border-r-white/6 border-t border-t-white/12 bg-gradient-to-b from-zinc-700 to-zinc-800 px-4 py-2 text-sm font-medium text-zinc-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_1px_3px_rgba(0,0,0,0.2)] transition-[border-color,box-shadow] duration-150 ease-out hover:border-t-white/18 active:translate-y-[0.5px] active:shadow-[inset_0_1px_3px_rgba(0,0,0,0.3)]"
        >
          Endpoint reference
        </Link>
      </div>

      <div className="mt-8 max-w-2xl">
        <Code
          lang="sh"
          code={`go get github.com/kaiizer777/go-auth
go get github.com/kaiizer777/go-auth/db/gorm # or db/mongo`}
        />
      </div>

      <dl className="mt-10 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-white/8 bg-white/8 sm:grid-cols-4">
        {STATS.map(([value, label]) => (
          <div key={label} className="flex flex-col bg-[#0a0a0c] px-5 py-4">
            <dt className="order-2 mt-1 text-xs text-zinc-500">{label}</dt>
            <dd className="order-1 font-mono text-xl font-semibold tracking-tight text-zinc-100">
              {value}
            </dd>
          </div>
        ))}
      </dl>

      <div className="mt-6 flex items-baseline justify-between">
        <p className="font-mono text-[11px] font-medium uppercase tracking-[0.18em] text-zinc-500">
          Start anywhere
        </p>
        <Link href="/docs" className="text-xs text-zinc-500 transition-colors hover:text-emerald-300">
          Browse all docs →
        </Link>
      </div>
      <div className="mt-3 grid gap-4 sm:grid-cols-2">
        {CARDS.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="group rounded-xl border border-white/8 bg-gradient-to-b from-white/[0.04] to-transparent p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors duration-150 hover:border-emerald-400/40"
          >
            <div className="mb-3 flex items-center justify-between">
              <span className="font-mono text-[11px] tracking-[0.12em] text-zinc-600">
                {card.index}
              </span>
              <span
                aria-hidden="true"
                className="text-sm text-zinc-600 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-emerald-300"
              >
                →
              </span>
            </div>
            <h2 className="text-[15px] font-semibold tracking-tight text-zinc-100">
              {card.title}
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
              {card.body}
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
