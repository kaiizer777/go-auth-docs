import { Code, KeyTable, PageHeader, Section } from "@/components";

export default function GettingStarted() {
  return (
    <div>
      <PageHeader
        kicker="Getting started"
        title="Getting started"
        lede="What go-auth is, how the V1 phases map to these docs, and where to go first."
      />
      <Section title="What go-auth is">
        <p>
          go-auth is a session-based authentication library for Go: email and
          password auth with Argon2id, SHA-256-hashed sessions over dual
          cookie/bearer transports, TOTP two-factor, OAuth login, and hardened
          middleware (CSRF, rate limiting, security headers).
        </p>
      </Section>
      <Section title="Phase map">
        <KeyTable
          rows={[
            ["Core auth", "Signup, login, verification, password reset."],
            ["Sessions", "Transports, timeouts, rotation, revocation."],
            ["Security baseline", "CSRF, rate limits, security headers."],
            ["OAuth / TOTP", "Provider login and two-factor challenges."],
            ["Database", "Postgres reference, MySQL 8, MongoDB 6 adapters."],
            ["Errors / Testing", "Typed error codes and verification workflow."],
          ]}
        />
      </Section>
      <Section title="Reading order">
        <Code code={`# Suggested path through these docs\ninstallation → quickstart → configuration → core-auth → sessions → security → middleware → auth-flows`} />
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
