import Link from "next/link";

const CARDS = [
  {
    href: "/docs/core-auth",
    title: "Email + password auth",
    body: "Argon2id hashing, ASVS L1 password policy, 3,000-entry blocklist, anti-enumeration.",
  },
  {
    href: "/docs/sessions",
    title: "Sessions",
    body: "128-bit IDs, SHA-256 at rest, cookie + bearer transports, idle and absolute timeouts.",
  },
  {
    href: "/docs/security",
    title: "Security baseline",
    body: "Headers, Double Submit CSRF, rate limits, zero-leak slog audit logging.",
  },
  {
    href: "/docs/oauth",
    title: "OAuth login",
    body: "Google, GitHub, Apple, Microsoft, X, Facebook, Discord with PKCE, state defense, verified-email linking.",
  },
  {
    href: "/docs/totp",
    title: "TOTP / 2FA",
    body: "RFC 6238 codes, AES-256-GCM secrets, Argon2id backup codes, challenge tokens.",
  },
  {
    href: "/docs/database",
    title: "Databases",
    body: "PostgreSQL reference, MySQL 8, MongoDB 6 adapters behind one db.Store.",
  },
];

export default function Home() {
  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-400">
        GO-Auth V1
      </p>
      <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-zinc-50">
        Authentication for Go, documented end to end.
      </h1>
      <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-zinc-400">
        GO-Auth is a framework-agnostic Go library built on{" "}
        <code className="font-mono text-[14px] text-zinc-200">
          net/http.ServeMux
        </code>{" "}
        with PostgreSQL as the reference store, typed errors, async email
        hooks, sessions, an ASVS L1 security baseline, OAuth, and TOTP. This
        site is the complete V1 reference.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/quickstart"
          className="rounded-md bg-emerald-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-300"
        >
          Get started
        </Link>
        <Link
          href="/docs/endpoints"
          className="rounded-md border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white"
        >
          Endpoint reference
        </Link>
      </div>
      <div className="mt-10 grid gap-4 sm:grid-cols-2">
        {CARDS.map((card) => (
          <Link
            key={card.href}
            href={card.href}
            className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-emerald-400/40 hover:bg-zinc-900/80"
          >
            <h2 className="text-[15px] font-semibold text-zinc-100">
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
