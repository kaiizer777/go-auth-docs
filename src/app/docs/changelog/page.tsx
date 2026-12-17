import Link from "next/link";
import { Callout, Code, KeyTable, PageHeader, Section } from "@/components";

export default function Changelog() {
  return (
    <div>
      <PageHeader
        kicker="Changelog"
        title="Changelog"
        lede="Release notes and migration guidance for GO-Auth. v0.6.0 adds passkeys, magic links, lifecycle hooks, user management, and audit logs, and removes the /api/auth aliases and legacy /sessions routes. The v0.5.0 record below is kept as history."
      />
      <Section title="v0.6.0">
        <p>
          v0.6.0 is a breaking release. Eight behaviour changes need code or
          configuration migration before you bump the module pin: cookie paths
          that must cover <code>/auth</code>, the canonical error envelope on
          user and audit handlers, the removed <code>/api/auth</code> aliases
          and legacy <code>/sessions</code> routes, removed TOTP backup-code
          helpers and the new <code>HashParams</code> constructor, and updated
          user/audit handler and <code>user.Service</code> signatures.
          Passkeys, magic links, lifecycle hooks, user management, and audit
          logs are new.
        </p>
        <Callout variant="warning" title="Read the breaking changes first">
          <p>
            Do not bump to v0.6.0 until you have worked through the{" "}
            <a
              href="#v0-6-0-breaking-changes"
              className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
            >
              breaking changes
            </a>{" "}
            below and the{" "}
            <a
              href="#upgrading-from-v0-5-0"
              className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
            >
              upgrade checklist
            </a>
            . Removed routes and helpers fail with 404 or a compile error, not a
            warning.
          </p>
        </Callout>
      </Section>
      <Section title="v0.6.0 breaking changes">
        <p>
          Each topic below names the removed or changed surface, shows the old
          shape and the v0.6.0 replacement, and states what fails if you skip
          the migration.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          1. Cookie paths must cover /auth
        </h3>
        <p>
          <code>SessionCookiePath</code> and <code>OAuth.StateCookiePath</code>{" "}
          now accept <code>/</code> (the default) or <code>/auth</code>. A
          narrower value such as <code>/auth/oauth</code> is rejected at
          validation instead of silently dropping the cookie on the other
          routes. If you set a narrower path, expire the existing session cookie
          at its previous <code>Path</code> and <code>Domain</code>, or change{" "}
          <code>SessionCookieName</code> to force re-login; otherwise the stale,
          more-specific cookie shadows the new one until it expires.
        </p>
        <Code
          lang="go"
          code={`// Cookie path fields only — never log or hard-code a cookie value.
cfg.SessionCookiePath = "/auth"   // "/" (default) or "/auth"
cfg.OAuth.StateCookiePath = "/auth"
// A narrower path such as "/auth/oauth" fails Config.Validate.`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          2. User and audit handler errors use the canonical envelope
        </h3>
        <p>
          User and audit handler error responses now use the canonical{" "}
          <code>{'{"code","message"}'}</code> envelope via{" "}
          <code>autherr.WriteJSON</code>, replacing ad-hoc{" "}
          <code>{'{"error"}'}</code> bodies. HTTP statuses are preserved through
          the existing code mapping, and messages are the canonical status
          texts. See{" "}
          <Link
            href="/docs/errors"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            error handling
          </Link>
          .
        </p>
        <Code
          lang="http"
          code={`// before
{"error":"..."}

// after
{"code":"VALIDATION_ERROR","message":"..."}`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          3. /api/auth/* removed
        </h3>
        <p>
          All 36 <code>/api/auth/*</code> alias routes are removed. Requests to
          those paths now return <code>404 NOT_FOUND</code>; the{" "}
          <code>/auth/*</code> routes are unchanged. See the{" "}
          <Link
            href="/docs/endpoints/core"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            core endpoint reference
          </Link>
          .
        </p>
        <Code
          lang="http"
          code={`GET /api/auth/...  -> 404 NOT_FOUND
GET /auth/...      -> unchanged`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          4. Legacy /sessions/* removed
        </h3>
        <p>
          The legacy session routes are removed and now return{" "}
          <code>404 NOT_FOUND</code>; session routes remain available under{" "}
          <code>/auth</code>.
        </p>
        <Code
          lang="http"
          code={`GET    /sessions/me     -> 404 NOT_FOUND
DELETE /sessions/me     -> 404 NOT_FOUND
GET    /sessions        -> 404 NOT_FOUND
DELETE /sessions        -> 404 NOT_FOUND
POST   /sessions/rotate -> 404 NOT_FOUND`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          5. TOTP backup-code helpers removed
        </h3>
        <p>
          The exported <code>totp.HashBackupCodes</code> and{" "}
          <code>totp.VerifyAndConsumeBackupCode</code> functions are gone.
          Hashing and verification now run through the TOTP service constructed
          with <code>totp.NewServiceWithStore</code>, and callers use{" "}
          <code>Service.VerifyBackupCode(ctx, userID, backupCode, clientIP)</code>.
          See{" "}
          <Link
            href="/docs/totp"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            TOTP / 2FA flows
          </Link>
          .
        </p>
        <Code
          lang="go"
          code={`// before
hash := totp.HashBackupCodes(codes)
ok := totp.VerifyAndConsumeBackupCode(...)

// after
ok, err := totpSvc.VerifyBackupCode(ctx, userID, backupCode, clientIP)`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          6. TOTP constructor takes crypto.HashParams
        </h3>
        <p>
          <code>totp.NewServiceWithStore</code> now takes{" "}
          <code>crypto.HashParams</code> as its third parameter, between the
          TOTP config and the limiter. The parameters are validated at
          construction and invalid values return <code>CodeInvalidConfig</code>.
          <code>crypto.HashParams</code> is{" "}
          <code>
            {"{Memory, Time, Parallelism, SaltLength, KeyLength}"}
          </code>
          , defaulted by <code>crypto.DefaultHashParams()</code>; per-service
          parameters replace the old process-wide Argon2 state.
        </p>
        <Code
          lang="go"
          code={`// before
svc, err := totp.NewServiceWithStore(store, cfg.TOTP, limiter, logger)

// after
hashParams := crypto.DefaultHashParams()
svc, err := totp.NewServiceWithStore(store, cfg.TOTP, hashParams, limiter, logger)
if err != nil {
    // CodeInvalidConfig for invalid parameters
}`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          7. User and audit handler constructors updated
        </h3>
        <p>
          <code>
            NewUserHandler(svc, resolver *ratelimit.IPResolver, opts
            ...UserOption)
          </code>{" "}
          and <code>NewAuditHandler(svc, opts ...AuditOption)</code> no longer
          take a <code>config.Config</code> argument, which was never used. The
          variadic options supply custom limiters.
        </p>
        <Code
          lang="go"
          code={`// before
userH := handler.NewUserHandler(cfg, svc, limiter)
auditH := handler.NewAuditHandler(cfg, svc)

// after
userH := handler.NewUserHandler(svc, resolver)
auditH := handler.NewAuditHandler(svc)`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          8. user.Service profile and deletion calls take IP and user-agent
        </h3>
        <p>
          <code>UpdateProfile</code> and <code>DeleteAccount</code> now take the
          resolved client IP and the request user agent, so audit entries record
          who performed the operation.
        </p>
        <Code
          lang="go"
          code={`// before
view, err := svc.UpdateProfile(ctx, userID, req)
err = svc.DeleteAccount(ctx, userID)

// after
view, err := svc.UpdateProfile(ctx, userID, req, clientIP, userAgent)
err = svc.DeleteAccount(ctx, userID, clientIP, userAgent)`}
        />
      </Section>
      <Section title="v0.6.0 added">
        <p>
          v0.6.0 adds several new surfaces on top of the existing auth stack,
          plus a request timeout and a published OpenAPI specification.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Passkeys / WebAuthn
        </h3>
        <p>
          Passwordless authentication with registration and login ceremonies,
          credential management endpoints, GORM/MongoDB/SQL storage adapters,
          and security audit/hook integration. See{" "}
          <Link
            href="/docs/passkeys"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            passkeys
          </Link>
          , the{" "}
          <Link
            href="/docs/endpoints/passkeys"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            passkey endpoints
          </Link>
          , and the{" "}
          <Link
            href="/docs/api-reference/identity#passkey-webauthn-ceremonies-credentials"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            identity API passkey section
          </Link>
          .
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Magic links
        </h3>
        <p>
          Passwordless email login with anti-enumeration initiation, single-use
          token verification, TOTP 2FA handoff, rate limiting, and a
          fragment-based landing shell. Mailbox proof rechecks the token address
          and prior completion inside the transaction; dispatch failures log
          only a safe code and error type. See{" "}
          <Link
            href="/docs/magic-links"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            magic links
          </Link>
          , the{" "}
          <Link
            href="/docs/endpoints/magic-links"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            magic-link endpoints
          </Link>
          , and the{" "}
          <Link
            href="/docs/api-reference/identity#magiclink-passwordless-email-links"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            identity API magiclink section
          </Link>
          .
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Lifecycle hooks
        </h3>
        <p>
          Typed <code>hooks.Hooks</code> with <code>WithHooks</code> and{" "}
          <code>WithHookMode</code>, providing blocking and bounded
          non-blocking dispatchers across auth, OAuth, TOTP, session, and HTTP
          login-failure flows, drained on <code>Auth.Close()</code>. See{" "}
          <Link
            href="/docs/hooks"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            lifecycle hooks
          </Link>
          , the{" "}
          <Link
            href="/docs/hooks/reference"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            hooks reference
          </Link>
          , and the{" "}
          <Link
            href="/docs/api-reference/core#hooks-lifecycle-dispatcher"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            core API hooks section
          </Link>
          .
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          User management and audit logs
        </h3>
        <p>
          Self-service user management and security audit log APIs, stores, and
          HTTP endpoints behind session authentication and CSRF protection. See{" "}
          <Link
            href="/docs/user-management"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            user management
          </Link>
          , the{" "}
          <Link
            href="/docs/endpoints/user"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            user endpoints
          </Link>
          , the{" "}
          <Link
            href="/docs/api-reference/identity#user-profile-account-lifecycle"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            identity API user section
          </Link>
          ,{" "}
          <Link
            href="/docs/audit-logs"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            audit logs
          </Link>
          , the{" "}
          <Link
            href="/docs/endpoints/audit-logs"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            audit-log endpoints
          </Link>
          , and the{" "}
          <Link
            href="/docs/api-reference/security-storage#audit-security-event-log"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            security &amp; storage API audit section
          </Link>
          .
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Request timeout and OpenAPI
        </h3>
        <p>
          <code>config.Config</code> gains <code>RequestTimeout</code> (default
          30s, validated 1s–60s) bounding request execution in the default
          handler chain, with expired requests receiving a 503 timeout response.
          See{" "}
          <Link
            href="/docs/configuration"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            configuration
          </Link>
          . The repository root now ships <code>openapi.yaml</code> describing
          the <code>/auth/*</code> route family plus <code>GET /health</code>{" "}
          with the canonical error schema; a handler test freezes it against the
          registered route surface.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Rate limiting, paging, and examples
        </h3>
        <KeyTable
          rows={[
            ["Account deletion", "Dedicated per-user and per-IP limiters (defaults sized like existing endpoint families, no new config surface); 429 before store work."],
            ["Profile updates", "Dedicated per-user and per-IP limiters with defaults sized like signup; root and handler options supply custom limiters."],
            ["Session endpoints", "Dedicated per-user and per-IP limiters; 429 with Retry-After before store work, and throttled logout or invalidate-all do not clear cookies."],
            ["Audit log paging", "Listing accepts an offset query parameter for paging beyond the first page."],
            ["examples/quickstart-api", "Runnable single-file API on Postgres via the GORM store, with docker compose, documented CSRF/cookie flows, and a CI build-and-vet check."],
          ]}
        />
      </Section>
      <Section title="v0.6.0 fixed">
        <p>
          The fixed items are grouped into six themes: audit log hardening,
          cache and cookie hygiene, handler and decoder robustness,
          email-change and account security, passkey hardening, and store parity
          with release tooling.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Audit log hardening
        </h3>
        <KeyTable
          rows={[
            ["Entry validation", "Nil entries are rejected, and a nil user ID or an event type, IP address, or user agent longer than 128, 64, or 512 bytes fails before any store call, consistently on every backend."],
            ["Listing", "Empty results return [] instead of null; a filter with no user ID is rejected; offsets above the bound are rejected and clamped in the service; listing is rate limited per user and per IP."],
            ["Responses and storage", "Listings send Cache-Control: no-store; the MySQL metadata TEXT default is removed; profile-update and account-deletion audit writes run inside the main transaction, so a failed audit write rolls back the mutation."],
          ]}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Cache and cookie hygiene
        </h3>
        <p>
          Login, session, TOTP status, passkey, profile, and logout responses now
          send <code>Cache-Control: no-store</code>. Cookie writers and handler
          construction fall back to <code>Path &quot;/&quot;</code> for invalid
          or non-covering session and OAuth state cookie paths. Protected routes
          authenticate before CSRF validation, and unsafe requests reject an
          Origin (or Referer-derived origin) that matches neither{" "}
          <code>AllowedOrigins</code> nor the request host. Session cookie
          writers and readers tolerate a nil or partial config.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Handler and decoder robustness
        </h3>
        <KeyTable
          rows={[
            ["Panic recovery", "The default handler chain recovers handler panics and returns the generic internal-error response instead of dropping the connection."],
            ["Strict decoding", "decodeJSON rejects undeclared fields; profile updates reject trailing data and nil bodies with 400 VALIDATION_ERROR."],
            ["Error text", "User and audit handlers return a generic internal-error message; known auth errors keep their canonical HTTP status."],
            ["Logout and rotation", "The fallback logout route is rate limited per IP and per user; session rotate logs CSRF cookie issuance failures."],
          ]}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Email-change and account security
        </h3>
        <p>
          A successful email change deletes all outstanding verification and
          password-reset tokens for the account and revokes every session with a
          credential-version bump, both in the same transaction, so tokens
          mailed to the old address and sessions minted before the change stop
          working.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Passkey hardening
        </h3>
        <p>
          <code>BeginLogin</code> decodes non-empty bodies through the shared
          decoder (unknown-field and trailing-data rejection, 1 MiB bound),
          credential lists send no-store, and list/delete and registration
          endpoints are rate limited per IP and per user. Login, magic-link, and
          OAuth two-step flows use separate per-step rate-limit keys.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Store parity and release tooling
        </h3>
        <p>
          GORM user deletion sweeps every user-owned child row in the delete
          transaction, matching Mongo and memstore on schemas without
          foreign-key cascades, and the in-memory audit store rejects duplicate
          IDs. A route-surface enumeration test covers all 77 registrations.
        </p>
      </Section>
      <Section title="Upgrading from v0.5.0">
        <KeyTable
          rows={[
            [
              "1. Bump the pins",
              "go get github.com/kaiizer777/go-auth@v0.6.0 plus the db/gorm, db/mongo, or tests submodule at @v0.6.0.",
            ],
            [
              "2. Fix cookie paths",
              "SessionCookiePath and OAuth.StateCookiePath must be / or /auth. Expire the old cookie at its old Path/Domain, or rename SessionCookieName.",
            ],
            [
              "3. Update TOTP construction",
              "Pass crypto.HashParams to totp.NewServiceWithStore, handle CodeInvalidConfig, and replace the removed backup-code helpers with Service.VerifyBackupCode.",
            ],
            [
              "4. Update handler constructors",
              "Drop the config.Config argument from NewUserHandler and NewAuditHandler, and pass an IP resolver to NewUserHandler.",
            ],
            [
              "5. Update user.Service calls",
              "Pass client IP and user agent to UpdateProfile and DeleteAccount.",
            ],
            [
              "6. Replace removed routes",
              "Move /api/auth/* and /sessions/* callers to /auth/*.",
            ],
            [
              "7. Handle the canonical envelope",
              "User and audit responses return {\"code\",\"message\"}; parse that shape instead of {\"error\"}.",
            ],
            [
              "8. Review limits and timeouts",
              "Account-deletion, profile, and session endpoints are rate limited; RequestTimeout defaults to 30s (1s–60s).",
            ],
            [
              "9. Adopt the new surfaces",
              "Wire passkeys, magic links, lifecycle hooks, user management, and audit logs where you need them.",
            ],
          ]}
        />
      </Section>
      <Section title="v0.5.0">
        <p>
          v0.5.0 is a breaking release. Eight behaviour changes need code or
          configuration migration before you bump the module pin: the
          removed MongoDB and email compatibility shims, unified unverified
          login errors, <code>TrustedProxies</code> catch-all rejection,
          legacy TOTP secret rejection, Argon2id caps validated at startup,
          fail-closed TOTP throttling, generic dispatch success at the HTTP
          layer with <code>error</code> returns to callers, and the new
          resend-verification endpoints.
        </p>
        <Callout variant="warning" title="Read the breaking changes first">
          <p>
            Do not bump to v0.5.0 until you have worked through the{" "}
            <a
              href="#breaking-changes"
              className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
            >
              breaking changes
            </a>{" "}
            below and the{" "}
            <a
              href="#upgrading-from-v0-4-0"
              className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
            >
              upgrade checklist
            </a>
            . Several changes fail closed at startup or login instead of
            warning.
          </p>
        </Callout>
      </Section>
      <Section title="Breaking changes">
        <p>
          Each topic below names the removed or changed surface, shows the
          old shape and the v0.5.0 replacement, and states what fails if you
          skip the migration.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          1. MongoDB and email compatibility shims removed
        </h3>
        <p>
          The pre-v0.5.0 compatibility shims are gone. Removed names include{" "}
          <code>config.MongoConfig</code>, the <code>Config.Mongo</code>{" "}
          field, the <code>DatabaseTypeMongo</code> constant, the{" "}
          <code>&quot;mongo&quot;</code> database-type value, and the direct{" "}
          <code>Config.SendVerificationEmail</code> /{" "}
          <code>Config.SendPasswordResetEmail</code> fields on{" "}
          <code>Config</code>. Code using any of them no longer compiles.
        </p>
        <Code
          lang="go"
          code={`// Before v0.5.0 (removed — no longer compiles):
cfg.DatabaseType = config.DatabaseTypeMongo; // removed constant
cfg.DatabaseType = "mongo"                   // removed value
// removed type/fields:
//   config.MongoConfig, Config.Mongo,
//   Config.SendVerificationEmail, Config.SendPasswordResetEmail`}
        />
        <Code
          lang="go"
          filename="config_v050.go"
          code={`// v0.5.0 — MongoDB config
cfg.DatabaseType = config.DatabaseTypeMongoDB
cfg.MongoDB = config.MongoDBConfig{
    DatabaseName:           "goauth",
    ConnectTimeout:         10 * time.Second,
    ServerSelectionTimeout: 10 * time.Second,
    MaxConnIdleTime:        30 * time.Minute,
}

// v0.5.0 — email hooks on the facade config.
// Simple (ctx, recipient, token) funcs, NOT payload funcs:
// goauth.NewWithStore wraps these into payload funcs internally
// and builds the dispatcher only if a hook is non-nil.
cfg.EmailHooks.SendVerificationEmail = func(ctx context.Context, recipient, token string) error {
    // send token to recipient via your provider
    return nil
}
cfg.EmailHooks.SendPasswordResetEmail = func(ctx context.Context, recipient, token string) error {
    return nil
}`}
        />
        <p>
          Do not confuse the two hook shapes. <code>cfg.EmailHooks</code>{" "}
          takes the simple <code>(ctx, recipient, token)</code> funcs above.
          <code>email.DispatcherConfig</code> funcs keep the payload shape
          (<code>email.VerificationEmailPayload</code> and{" "}
          <code>email.PasswordResetEmailPayload</code>) when you build an{" "}
          <code>email.NewAsyncDispatcher</code> yourself.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          2. Unverified password login returns 401, not 403
        </h3>
        <p>
          A correct password on an unverified account no longer returns{" "}
          <code>403 EMAIL_NOT_VERIFIED</code> from <code>POST /auth/login</code>.
          Login now returns the same generic error as a wrong password or an
          unknown account, so the response reveals nothing about verification
          state:
        </p>
        <Code
          lang="http"
          code={`POST /auth/login
401 INVALID_CREDENTIALS`}
        />
        <p>
          This is scoped to password login. The
          <code>EMAIL_NOT_VERIFIED</code> 403 code still exists, and TOTP
          enrolment still returns it when the account is unverified. Do not
          delete the code from your error handling.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          3. TrustedProxies catch-all entries rejected at startup
        </h3>
        <p>
          <code>Config.Validate</code> now rejects any trusted-proxy prefix
          with <code>Bits() == 0</code>. IPv4-in-IPv6 values are unmapped
          first, so the mapped catch-all normalises to <code>/0</code> and is
          rejected the same way. A rejected config fails startup; it is not a
          warning.
        </p>
        <Code
          lang="go"
          code={`// Rejected by Config.Validate:
cfg.TrustedProxies = []string{"0.0.0.0/0"}
cfg.TrustedProxies = []string{"::/0"}
cfg.TrustedProxies = []string{"::ffff:0.0.0.0/96"} // unmaps to /0

// Allowed — specific proxy ranges only:
cfg.TrustedProxies = []string{"10.0.0.0/8"}`}
        />
        <p>
          In the rate limiter, when every hop in the forwarded chain is
          trusted, resolution falls back to the socket peer instead of
          trusting the forwarded client address.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          4. Legacy TOTP secrets rejected — affected users must re-enrol
        </h3>
        <p>
          <code>SecretSealer.Open</code> now accepts the envelope format only.
          A stored non-envelope (raw) blob fails authentication for every
          owner; there is no raw <code>nonce||ciphertext||tag</code>{" "}
          fallback. Non-envelope rows therefore no longer verify, confirm, or
          rewrap. Affected users must re-enrol in TOTP. (The reserved{" "}
          <code>&quot;legacy&quot;</code> key-id label in the keyring
          composition still exists — it is a key-id label, not the removed
          raw-blob fallback.)
        </p>
        <Code
          lang="go"
          filename="rewrap_totp.go"
          code={`rewritten, err := totp.RewrapSecrets(ctx, rewrapStore, cfg.TOTP, logger)
if err != nil {
    // Aborts on the first row it cannot open (including any
    // non-envelope row) and returns the count rewritten so far.
    return err
}`}
        />
        <p>
          Run the rewrap sweep before relying on existing TOTP secrets: if it
          aborts on a non-envelope row, that user re-enrols rather than
          verifying with the legacy blob.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          5. Argon2id maxima enforced at startup
        </h3>
        <p>
          <code>Argon2Config</code> values above the caps below are rejected
          by <code>Config.Validate</code> at startup (values below the
          existing minima were already rejected). Defaults are unchanged.
        </p>
        <KeyTable
          rows={[
            ["Memory (KiB)", "Maximum 262144, default 65536."],
            ["Time", "Maximum 10, default 3."],
            ["Parallelism", "Maximum 16, default 4."],
            ["SaltLength", "Maximum 64, default 16."],
            ["KeyLength", "Maximum 128, default 32."],
          ]}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          6. TOTP service fails closed: nil limiter is throttled, disable is throttled
        </h3>
        <p>
          Passing a nil limiter to <code>totp.NewServiceWithStore</code> no
          longer means unlimited attempts. A nil limiter is replaced with one
          built from <code>AttemptWindow</code> and{" "}
          <code>MaxAttemptsPerWindow</code> (defaults: 5 attempts per 5
          minutes). <code>DisableTOTP</code> is also throttled per user before
          any credential check.
        </p>
        <Code
          lang="go"
          code={`// nil limiter now fails closed (throttled from
// AttemptWindow / MaxAttemptsPerWindow, defaults 5m / 5):
totpSvc, err := totp.NewServiceWithStore(store, cfg.TOTP, nil, logger)
if err != nil {
    return err
}`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          7. Dispatchers return error to callers; HTTP stays generic
        </h3>
        <p>
          Both dispatcher interfaces now return <code>error</code>. Callers
          see the failure (closed dispatcher, nil hook, overflow, timeout);
          the HTTP layer is unchanged: signup, password-reset request, and
          resend return the same generic 200 on dispatch failure, so the wire
          response still leaks nothing. Log the returned error before
          reporting generic success — the auth layer does not surface these
          codes on the wire.
        </p>
        <Code
          lang="go"
          code={`type Dispatcher interface {
    DispatchVerification(ctx context.Context, payload email.VerificationEmailPayload) error
    DispatchPasswordReset(ctx context.Context, payload email.PasswordResetEmailPayload) error
    Shutdown(ctx context.Context) error
}

if err := disp.DispatchVerification(ctx, payload); err != nil {
    // EMAIL_HOOK_NIL / EMAIL_DISPATCH_FAILED / timeout:
    // log here; HTTP clients still get the generic success response.
    logger.Error("verification dispatch failed", "err", err)
}`}
        />
        <p>
          A nil hook now returns the <code>EMAIL_HOOK_NIL</code> error to the
          caller instead of silently returning nothing. Wire a real provider,
          or handle the error.
        </p>
      </Section>
      <Section title="Added">
        <p>
          v0.5.0 adds one endpoint: resend verification.{" "}
          <code>POST /auth/verify/resend</code> (alias{" "}
          <code>POST /api/auth/verify-email/resend</code>) rotates the
          verification token and always answers with the same generic
          success message, so it leaks nothing about whether an account
          exists or is already verified.
        </p>
        <Code
          lang="bash"
          code={`# Resend a verification link (rotates the token)
curl -X POST https://auth.example.com/auth/verify/resend \\
  -H "Content-Type: application/json" \\
  -d '{"email": "user@example.com"}'

# Alias route (same handler)
curl -X POST https://auth.example.com/api/auth/verify-email/resend \\
  -H "Content-Type: application/json" \\
  -d '{"email": "user@example.com"}'`}
        />
        <Code
          lang="go"
          code={`// Service layer: silent success for unknown, already-verified,
// and dispatch-failed accounts.
err := authSvc.ResendVerification(ctx, auth.ResendVerificationRequest{
    Email: "user@example.com",
})
if err != nil {
    return err
}`}
        />
        <p>
          The generic success message is:{" "}
          <code>
            if an account with that email exists and is unverified, a
            verification link has been sent
          </code>
          . Unknown accounts, already-verified accounts, and dispatch
          failures all get this same answer. Dedicated account and IP rate
          limiters guard the route.
        </p>
      </Section>
      <Section title="Fixed">
        <p>
          The fixed items are grouped into four themes: duplicate
          classification by structured driver codes, MongoDB exclusive-read
          fencing, OAuth state replay resistance, and login rate-limit
          bucket resets. The mapped catch-all trusted-proxy rejection
          (<code>::ffff:0.0.0.0/96</code>) is covered as breaking change 3
          above and is not repeated here.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Duplicate classification by structured codes
        </h3>
        <KeyTable
          rows={[
            [
              "MongoDB duplicates",
              "Classified by structured driver code and index instead of message matching.",
            ],
            [
              "SQL duplicates",
              "Classified by constraint name against the database error.",
            ],
            [
              "OAuth duplicates",
              "Unique-violation classification uses anchored codes, including rejection at the identifier end.",
            ],
            [
              "TOTP replay",
              "Replay classification uses anchored codes as well.",
            ],
          ]}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Fencing and replay resistance
        </h3>
        <p>
          MongoDB TOTP secret reads now use exclusive-read fencing. OAuth
          state handling no longer evicts consumed state tokens under flood:
          a consumed token stays consumed instead of becoming replayable when
          the store fills up.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Login rate-limit resets
        </h3>
        <p>
          A successful login resets the account and IP rate-limit buckets.
          This fixes shared-NAT lockouts, where users behind one address
          punished each other through a shared bucket.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Test harness and release tooling
        </h3>
        <p>
          Test-harness safety: the <code>password</code> query parameter is
          redacted in database URLs, and the e2e harness refuses database
          names that do not end in <code>_test</code>. Maintainer-facing
          release tooling now rejects changeset frontmatter and verifies
          published adapters at release time.
        </p>
      </Section>
      <Section title="Upgrading from v0.4.0">
        <KeyTable
          rows={[
            [
              "1. Bump the pins",
              "go get github.com/kaiizer777/go-auth@v0.5.0 plus the db/gorm or db/mongo submodule at @v0.5.0.",
            ],
            [
              "2. Replace MongoDB config",
              "DatabaseTypeMongoDB and MongoDBConfig replace the removed compat shims; see Breaking changes topic 1.",
            ],
            [
              "3. Move email hooks",
              "Assign simple (ctx, recipient, token) funcs to cfg.EmailHooks; the facade adapts them internally.",
            ],
            [
              "4. Audit TrustedProxies",
              "Remove catch-all entries (0.0.0.0/0, ::/0, ::ffff:0.0.0.0/96); Config.Validate rejects them at startup.",
            ],
            [
              "5. Re-enrol legacy TOTP users",
              "Non-envelope TOTP secrets no longer verify; affected users must re-enrol.",
            ],
            [
              "6. Check Argon2id and TOTP limits",
              "Values above the new caps are rejected at startup; a nil TOTP limiter now builds a throttled limiter.",
            ],
            [
              "7. Handle dispatcher errors",
              "Both dispatcher interfaces return error to the caller; the HTTP layer still answers generic success.",
            ],
          ]}
        />
      </Section>
      <Section title="Documentation site DX pass">
        <p>
          This pass audited the docs webapp itself (router, sidebar, top nav,
          pager, Changelog, ⌘K search and the &quot;On this page&quot; index)
          against the v0.6.0 surface. Each row is an audit finding and the fix
          that landed with it; no library behavior or code sample changed.
        </p>
        <KeyTable
          rows={[
            ["Redirect alias", "/docs/oauth-extended had three definitions (next.config.ts:8-12, the page, search-index.ts:659-667) → next.config.ts is the single owner; the unreachable page and the search entry are removed."],
            ["Header quick links", "Guides matched only /docs/getting-started (chrome.tsx:920-924) → prefixes are derived from NAV_SECTIONS and every nav route matches exactly one group."],
            ["404 copy", "\"docs overview\" pointed at /docs, which redirects (not-found.tsx:12-15) → copy points at the docs home and ⌘K."],
            ["Nav registration", "Ten v0.6.0 sub-pages were absent from NAV_SECTIONS (nav.ts:37-325) → each is registered right after its parent, so breadcrumbs and the Previous/Next pager resolve them."],
            ["Search & TOC indexes", "Section entries still described pre-split pages → reconciled with the final pages; scripts/link-check.mjs validates every anchor."],
            ["TOC seed", "The /docs key described a page that always redirects, and five parent lists kept pre-split Sections (toc-index.ts:394-399) → /docs is removed and every list matches its page in order."],
            ["Changelog links", "Nine absolute internal links used a raw anchor (changelog/page.tsx:83-323) → converted to next/link; same-page #anchors stay plain anchors."],
            ["Internal link check", "No checker existed (package.json:1) → scripts/link-check.mjs and npm run link-check."],
            ["Duplicate nav concepts", "/docs/errors vs /docs/error-reference and /docs/email vs /docs/email-claims read as duplicates → blurbs now state the difference (handling guide vs code catalogue; delivery hooks vs dispatch + ownership)."],
          ]}
        />
      </Section>
    </div>
  );
}
