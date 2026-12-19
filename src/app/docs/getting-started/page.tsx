import Link from "next/link";
import { Code, KeyTable, PageHeader, Section } from "@/components";

export default function GettingStarted() {
  return (
    <div>
      <PageHeader
        kicker="Getting Started"
        title="Getting started"
        lede="What GO-Auth is, how this reference is organized, and where to go first."
      />
      <Section title="What GO-Auth is">
        <p>
          GO-Auth is a session-based authentication library for Go: email and
          password auth with Argon2id, SHA-256-hashed sessions over dual
          cookie/bearer transports, TOTP two-factor, OAuth login, and hardened
          middleware (CSRF, rate limiting, security headers).
        </p>
      </Section>
      <Section title="Map">
        <KeyTable
          rows={[
            ["Core auth", "Signup, login, verification, password reset."],
            ["Sessions", "Transports, timeouts, rotation, revocation."],
            ["Security baseline", "CSRF, rate limits, security headers."],
            ["OAuth / TOTP", "Provider login and two-factor challenges."],
            ["Database", "Postgres 16 reference, MySQL 8, MongoDB 6 adapters."],
            ["Errors / Testing", "Typed error codes and test suites."],
          ]}
        />
      </Section>
      <Section title="Reading order">
        <div className="overflow-hidden rounded-lg border border-zinc-800 border-t-white/10 bg-gradient-to-b from-zinc-900/90 to-zinc-950/90 shadow-[0_2px_8px_rgba(0,0,0,0.35)]">
          <pre className="overflow-x-auto px-4 py-3.5 font-mono text-[13px] leading-[1.55] text-zinc-200">
            <code className="block min-w-max">
              <span className="text-zinc-500"># Suggested path through these docs</span>
              {"\ninstallation → quickstart → configuration → core-auth → sessions → security → middleware → auth-flows"}
            </code>
          </pre>
        </div>
      </Section>
      <Section title="First handler in thirty seconds">
        <p>
          The shape of every integration: build a validated config, construct
          the stack once, mount it. Full wiring is on the{" "}
          <Link href="/docs/quickstart" className="text-emerald-300 hover:underline">
            quickstart page
          </Link>
          .
        </p>
        <Code
          code={`cfg := config.DefaultConfig()
cfg.DatabaseURL = os.Getenv("DATABASE_URL")
cfg.BaseURL = "https://app.example.com"

gormDB, err := gormstore.Connect(cfg)
if err != nil {
    log.Fatal(err)
}
store, err := gormstore.New(gormDB)
if err != nil {
    log.Fatal(err)
}
auth, err := goauth.NewWithStore(store, cfg)
if err != nil {
    log.Fatal(err)
}
defer auth.Close()
http.ListenAndServe(":8080", auth.Handler())`}
        />
      </Section>
      <Section title="Where detail lives">
        <p>
          Quickstart runs the first handler; configuration covers every
          config.Config knob; the database page compares store adapters. This
          page orients only and duplicates none of them.
        </p>
      </Section>
    </div>
  );
}
