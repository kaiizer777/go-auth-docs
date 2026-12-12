import Link from "next/link";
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
          Excess attempts are rejected via autherr.WriteHTTP without a
          Retry-After header (unlike WriteRateLimitError); backup codes draw
          from the same budget.
        </p>
      </Section>
      <Section title="Why does CSRF still trigger with a bearer token?">
        <p>
          The exemption needs a non-empty Bearer token, and declaring
          X-Auth-Type: bearer while a session cookie is present is rejected as
          ambiguous. On pre-auth routes, X-Auth-Type: bearer exempts the
          request when no session cookie is present.
        </p>
      </Section>
      <Section title="Where do secrets belong?">
        <p>
          Never in committed config. Keep DSNs and keys in environment or
          secret management; config.RedactURL and RedactMySQLDSN keep them out
          of logs.
        </p>
      </Section>
      <Section title="Why did my /api/auth verify call 404?">
        <p>
          Three routes are renamed under the alias prefix:{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth/verify → /api/auth/verify-email</code>
          ,{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth/password/reset-request → /api/auth/request-password-reset</code>
          , and{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth/password/reset → /api/auth/reset-password</code>
          . Everything else maps 1:1 — see{" "}
          <Link href="/docs/endpoints/core" className="text-emerald-300 hover:underline">
            endpoint reference
          </Link>
          .
        </p>
      </Section>
      <Section title="Why does standalone MongoDB return 501?">
        <p>
          Multi-document transactions need a replica set. Run MongoDB with
          one: standalone nodes fail closed, and the former
          AllowNonTransactionalMongo opt-in was removed in 0.4.0. See{" "}
          <Link href="/docs/database" className="text-emerald-300 hover:underline">
            database adapters
          </Link>
          .
        </p>
      </Section>
      <Section title="Which database should I pick?">
        <p>
          PostgreSQL 16+ is the canonical reference. MySQL 8.0+ and MongoDB 6.0+
          implement the same db.Store; the database page compares adapters.
        </p>
      </Section>
      <Section title="What changed when upgrading from v0.2.0 to v0.3.0?">
        <p>
          v0.3.0 is an API cleanup and fail-fast release with no breaking wire
          changes: rename{" "}
          <code className="font-mono text-[13px] text-zinc-200">errors</code>{" "}
          imports to{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            github.com/kaiizer777/go-auth/autherr
          </code>{" "}
          and use stdlib{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            errors.Is
          </code>
          /
          <code className="font-mono text-[13px] text-zinc-200">As</code>/
          <code className="font-mono text-[13px] text-zinc-200">Unwrap</code>{" "}
          with CamelCase sentinels (such as{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.ErrBackupCodeInvalid
          </code>
          ). Access OAuth/TOTP on{" "}
          <code className="font-mono text-[13px] text-zinc-200">*goauth.Auth</code>{" "}
          via{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            OAuthService()
          </code>{" "}
          and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            TOTPService()
          </code>{" "}
          (which fail closed with{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.CodeInvalidConfig
          </code>{" "}
          when unconfigured), pass{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            auth.EmailDispatcher
          </code>{" "}
          to{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            auth.NewWithStore
          </code>
          , handle{" "}
          <code className="font-mono text-[13px] text-zinc-200">error</code>{" "}
          returns from{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            session.NewServiceWithStore
          </code>
          ,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            totp.NewServiceWithStore
          </code>
          , and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            oauth.NewServiceWithRegistry
          </code>
          , pass{" "}
          <code className="font-mono text-[13px] text-zinc-200">uuid.UUID</code>{" "}
          to{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            totp.Service
          </code>{" "}
          methods, and wire{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            handler.New
          </code>{" "}
          as a pure assembler using{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            handler.WithPinger
          </code>
          ,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            WithTOTPService
          </code>
          ,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            WithTOTPLimiter
          </code>
          , and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            NewSessionHandler
          </code>
          .
        </p>
      </Section>
      <Section title="What changed when upgrading from v0.4.0 to v0.5.0?">
        <p>
          v0.5.0 is a breaking release: the MongoDB and email compatibility
          shims are removed, unverified password login returns generic{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            401 INVALID_CREDENTIALS
          </code>{" "}
          instead of 403, catch-all <code>TrustedProxies</code> entries are
          rejected at startup, legacy non-envelope TOTP secrets must re-enrol,
          Argon2id maxima and TOTP throttling are enforced fail-closed, and
          dispatchers return <code>error</code> to callers while HTTP stays
          generic. A resend-verification endpoint was added. Full old-to-new
          snippets and the upgrade checklist are on the{" "}
          <Link href="/docs/changelog" className="text-emerald-300 hover:underline">
            changelog
          </Link>{" "}
          page.
        </p>
      </Section>
    </div>
  );
}
