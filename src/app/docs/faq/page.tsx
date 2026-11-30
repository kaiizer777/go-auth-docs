import { PageHeader, Section } from "@/components";

export default function Faq() {
  return (
    <div>
      <PageHeader
        kicker="Reference"
        title="FAQ"
        lede="Short answers settled by the contract or the source. Anything speculative is out of scope here."
      />
      <Section title="Why does login sometimes return a challenge instead of a session?">
        <p>
          The account has TOTP enabled. The response carries
          two_factor_required with a challenge token valid for
          TOTP.ChallengeTokenTTL; verify a code or a backup code to complete
          the login.
        </p>
      </Section>
      <Section title="Why is my session rejected on the other transport?">
        <p>
          Transport binding is intentional: a cookie session is never accepted
          over the bearer header and vice versa. Read the raw ID from exactly
          the transport that created it.
        </p>
      </Section>
      <Section title="Why do I get 429 on TOTP verification?">
        <p>
          Code verification is bounded by TOTP.MaxAttemptsPerWindow per window.
          Excess attempts get 429 with a Retry-After wait; backup codes draw
          from the same budget.
        </p>
      </Section>
      <Section title="Why does CSRF still trigger with a bearer token?">
        <p>
          The exemption needs a non-empty Bearer token, and declaring
          X-Auth-Type: bearer while a session cookie is present is rejected as
          ambiguous. On pre-auth routes there is no bearer exemption at all.
        </p>
      </Section>
      <Section title="Where do secrets belong?">
        <p>
          Never in committed config. Keep DSNs and keys in environment or
          secret management; config.RedactURL and RedactMySQLDSN keep them out
          of logs.
        </p>
      </Section>
      <Section title="Which database should I pick?">
        <p>
          PostgreSQL is the canonical reference. MySQL 8.0+ and MongoDB 6.0+
          implement the same db.Store; the database page compares adapters.
        </p>
      </Section>
    </div>
  );
}
