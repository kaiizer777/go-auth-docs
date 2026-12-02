import Link from "next/link";
import { PageHeader, Section } from "@/components";

const API_GROUPS = [
  {
    href: "/docs/api-reference/core",
    label: "API: Core & Config",
    blurb:
      "Root goauth facade (New, NewWithDB, NewWithStore), config.DefaultConfig, handler mounting, and typed errors.",
  },
  {
    href: "/docs/api-reference/identity",
    label: "API: Identity & Auth",
    blurb:
      "auth, session, oauth, totp, and email packages covering credentials, cookies/bearer, PKCE/OIDC, 2FA, and mail dispatch.",
  },
  {
    href: "/docs/api-reference/security-storage",
    label: "API: Security & Storage",
    blurb:
      "csrf Double Submit middleware, ratelimit sliding windows, crypto keyrings/sealers, and the db.Store adapter contract.",
  },
];

export default function ApiReference() {
  return (
    <div>
      <PageHeader
        kicker="Reference"
        title="Go API reference"
        lede="Public Go packages, types, and entry points grouped by domain. Select a package group below for full signatures and usage."
      />
      <Section title="Package groups">
        <div className="grid gap-4 sm:grid-cols-2">
          {API_GROUPS.map((group) => (
            <Link
              key={group.href}
              href={group.href}
              className="group rounded-xl border border-white/8 bg-gradient-to-b from-white/[0.04] to-transparent p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors duration-150 hover:border-emerald-400/40"
            >
              <span className="flex items-center justify-between gap-2 text-[15px] font-semibold tracking-tight text-zinc-100">
                {group.label}
                <span
                  aria-hidden="true"
                  className="text-sm font-normal text-zinc-600 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-emerald-300"
                >
                  →
                </span>
              </span>
              <span className="mt-1.5 block text-sm leading-relaxed text-zinc-400">
                {group.blurb}
              </span>
            </Link>
          ))}
        </div>
      </Section>
    </div>
  );
}
