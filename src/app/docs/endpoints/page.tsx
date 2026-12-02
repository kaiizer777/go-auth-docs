import Link from "next/link";
import { PageHeader, Section } from "@/components";

const ENDPOINT_GUIDES = [
  {
    href: "/docs/endpoints/core",
    label: "Core & Session Endpoints",
    blurb:
      "Health check (/health), CSRF bootstrap, signup, login, email verification, password reset, and session lifecycle routes.",
  },
  {
    href: "/docs/endpoints/oauth-totp",
    label: "OAuth & TOTP Endpoints",
    blurb:
      "Provider redirect initiation, OAuth callbacks, TOTP enrollment, challenge verification, backup codes, and 2FA disablement.",
  },
];

export default function Endpoints() {
  return (
    <div>
      <PageHeader
        kicker="Reference"
        title="Endpoint reference"
        lede="HTTP routes mounted by goauth. Choose a reference section below for request payloads, response shapes, CSRF rules, and /api/auth aliases."
      />
      <Section title="Endpoint sections">
        <div className="grid gap-4 sm:grid-cols-2">
          {ENDPOINT_GUIDES.map((guide) => (
            <Link
              key={guide.href}
              href={guide.href}
              className="group rounded-xl border border-white/8 bg-gradient-to-b from-white/[0.04] to-transparent p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors duration-150 hover:border-emerald-400/40"
            >
              <span className="flex items-center justify-between gap-2 text-[15px] font-semibold tracking-tight text-zinc-100">
                {guide.label}
                <span
                  aria-hidden="true"
                  className="text-sm font-normal text-zinc-600 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-emerald-300"
                >
                  →
                </span>
              </span>
              <span className="mt-1.5 block text-sm leading-relaxed text-zinc-400">
                {guide.blurb}
              </span>
            </Link>
          ))}
        </div>
      </Section>
    </div>
  );
}
