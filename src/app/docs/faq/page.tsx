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
          Excess attempts are rejected via autherr.WriteJSON without a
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
          In 0.6.0 the whole{" "}
          <code className="font-mono text-[13px] text-zinc-200">/api/auth</code>{" "}
          family (36 routes) and the legacy{" "}
          <code className="font-mono text-[13px] text-zinc-200">/sessions</code>{" "}
          routes were removed, so requests to them return{" "}
          <code className="font-mono text-[13px] text-zinc-200">404 NOT_FOUND</code>
          . Use the{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth/*</code>{" "}
          paths in the{" "}
          <Link href="/docs/endpoints/core" className="text-emerald-300 hover:underline">
            endpoint reference
          </Link>{" "}
          or{" "}
          <code className="font-mono text-[13px] text-zinc-200">openapi.yaml</code>
          . Before 0.6.0 the aliases existed, and three routes were renamed
          under the alias prefix:{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth/verify → /api/auth/verify-email</code>
          ,{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth/password/reset-request → /api/auth/request-password-reset</code>
          , and{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth/password/reset → /api/auth/reset-password</code>
          .
        </p>
      </Section>
      <Section title="Why does standalone MongoDB return 501?">
        <p>
          Multi-document transactions need a replica set. Run MongoDB with
          one: standalone nodes fail closed, and the former
          AllowNonTransactionalMongo opt-in was removed in 0.7.0. See{" "}
          <Link href="/docs/database" className="text-emerald-300 hover:underline">
            database adapters
          </Link>
          .
        </p>
      </Section>
      <Section title="Which database should I pick?">
        <p>
          PostgreSQL 16+ is the canonical reference. MySQL 8.0+ and MongoDB 6.0+
          implement the same{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.Store</code> (
          <code className="font-mono text-[13px] text-zinc-200">db.CoreStore</code>{" "}
          plus the optional capability bundles):
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">OAuthStore</code>
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">TwoFactorStore</code>
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">AccountStore</code>
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              MagicLinkBackingStore
            </code>
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">PasskeyStore</code>
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">AuditStore</code>
          </li>
        </ul>
        <p>The database page compares adapters.</p>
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
      <Section title="What changed when upgrading from v0.5.0 to v0.6.0?">
        <p>
          v0.6.0 is a breaking release. The 36{" "}
          <code className="font-mono text-[13px] text-zinc-200">/api/auth/*</code>{" "}
          routes and{" "}
          <code className="font-mono text-[13px] text-zinc-200">GET/DELETE /sessions/me</code>
          ,{" "}
          <code className="font-mono text-[13px] text-zinc-200">GET/DELETE /sessions</code>
          ,{" "}
          <code className="font-mono text-[13px] text-zinc-200">POST /sessions/rotate</code>{" "}
          were removed and now return{" "}
          <code className="font-mono text-[13px] text-zinc-200">404 NOT_FOUND</code>
          .{" "}
          <code className="font-mono text-[13px] text-zinc-200">SessionCookiePath</code>{" "}
          (now{" "}
          <code className="font-mono text-[13px] text-zinc-200">Session.CookiePath</code>{" "}
          in v0.7.0) and{" "}
          <code className="font-mono text-[13px] text-zinc-200">OAuth.StateCookiePath</code>{" "}
          accept only{" "}
          <code className="font-mono text-[13px] text-zinc-200">/</code> or{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth</code>;
          narrower paths are rejected, and deployments that used one must
          expire the old cookie at its previous{" "}
          <code className="font-mono text-[13px] text-zinc-200">Path</code> and{" "}
          <code className="font-mono text-[13px] text-zinc-200">Domain</code> or
          change the cookie name.{" "}
          <code className="font-mono text-[13px] text-zinc-200">totp.NewServiceWithStore</code>{" "}
          takes{" "}
          <code className="font-mono text-[13px] text-zinc-200">crypto.HashParams</code>{" "}
          as its third argument, and{" "}
          <code className="font-mono text-[13px] text-zinc-200">totp.HashBackupCodes</code>{" "}
          and{" "}
          <code className="font-mono text-[13px] text-zinc-200">totp.VerifyAndConsumeBackupCode</code>{" "}
          were removed.{" "}
          <code className="font-mono text-[13px] text-zinc-200">NewUserHandler</code>{" "}
          and{" "}
          <code className="font-mono text-[13px] text-zinc-200">NewAuditHandler</code>{" "}
          no longer take{" "}
          <code className="font-mono text-[13px] text-zinc-200">config.Config</code>
          , user profile updates and deletion take client IP and user agent,
          and user and audit errors use the canonical{" "}
          <code className="font-mono text-[13px] text-zinc-200">&#123;"code","message"&#125;</code>{" "}
          envelope. New in 0.6.0: passkeys, magic links, typed hooks,
          self-service user management, audit logs, and{" "}
          <code className="font-mono text-[13px] text-zinc-200">RequestTimeout</code>{" "}
          (1s-60s, default 30s) — see the{" "}
          <Link href="/docs/passkeys" className="text-emerald-300 hover:underline">
            passkeys
          </Link>
          ,{" "}
          <Link href="/docs/magic-links" className="text-emerald-300 hover:underline">
            magic-links
          </Link>
          ,{" "}
          <Link href="/docs/hooks" className="text-emerald-300 hover:underline">
            hooks
          </Link>
          ,{" "}
          <Link href="/docs/user-management" className="text-emerald-300 hover:underline">
            user-management
          </Link>
          , and{" "}
          <Link href="/docs/audit-logs" className="text-emerald-300 hover:underline">
            audit-logs
          </Link>{" "}
          guides. The full upgrade checklist is on the{" "}
          <Link href="/docs/changelog" className="text-emerald-300 hover:underline">
            changelog
          </Link>{" "}
          page.
        </p>
      </Section>
      <Section title="Why does go-auth expose uuid.UUID instead of string?">
        <p>
          <code className="font-mono text-[13px] text-zinc-200">
            github.com/google/uuid
          </code>{" "}
          <code className="font-mono text-[13px] text-zinc-200">uuid.UUID</code>{" "}
          (v1.6.0 across all modules) is intentionally retained as the public
          identifier type for v1, with{" "}
          <code className="font-mono text-[13px] text-zinc-200">uuid.Nil</code>{" "}
          as the unset sentinel.
        </p>
        <p>
          Plain <code>string</code> and a local newtype were evaluated and
          rejected; replacing{" "}
          <code className="font-mono text-[13px] text-zinc-200">uuid.UUID</code>{" "}
          after v1 would be a breaking API change with no alias or wrapper.
        </p>
      </Section>
    </div>
  );
}
