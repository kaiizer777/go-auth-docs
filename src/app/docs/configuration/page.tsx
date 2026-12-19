import Link from "next/link";
import { Callout, Code, KeyTable, PageHeader, Section } from "@/components";

export default function Configuration() {
  return (
    <div>
      <PageHeader
        kicker="Getting Started"
        title="Configuration"
        lede="Everything flows through config.Config with validated, secure-by-default values from DefaultConfig()."
      />
      <Section title="Baseline">
        <p>
          Start from defaults and override only what deployment demands.
          Validate before serving — invalid values fail fast instead of
          misbehaving at runtime.
        </p>
        <Code
          code={`cfg := config.DefaultConfig()
cfg.BaseURL = "https://app.example.com" // required: builds email URLs, checked by Validate
cfg.DatabaseType = "postgres"           // postgres | mysql | mongodb

if err := cfg.Validate(); err != nil {
    log.Fatalf("invalid config: %v", err) // autherr.CodeInvalidConfig → fix before serving
}

// When supplying an external db.CoreStore (e.g. goauth.NewWithStore or auth.NewWithStore),
// ValidateForExternalStore() validates and normalizes config while skipping DatabaseURL:
if err := cfg.ValidateForExternalStore(); err != nil {
    log.Fatalf("invalid config: %v", err)
}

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
}`}
        />
      </Section>
      <Section title="Connection pool">
        <KeyTable
          rows={[
            ["MaxOpenConns (25)", "Ceiling on open database connections."],
            ["MaxIdleConns (10)", "Idle connections kept warm in the pool."],
            ["ConnMaxLifetime (1h)", "Maximum age of a pooled connection."],
            ["ConnMaxIdleTime (30m)", "Maximum idle time before a connection is closed."],
          ]}
        />
        <Code
          code={`cfg.MaxOpenConns = 25
cfg.MaxIdleConns = 10
cfg.ConnMaxLifetime = time.Hour
cfg.ConnMaxIdleTime = 30 * time.Minute`}
        />
      </Section>
      <Section title="Request timeout">
        <KeyTable
          rows={[
            ["RequestTimeout (30s)", "Per-request execution deadline in the default handler chain. Zero resolves to the 30s default; accepted range is 1s-60s; the guard cannot be disabled by configuration. Expiry returns 503 with {\"code\":\"INTERNAL_ERROR\",\"message\":\"request timed out\"}."],
          ]}
        />
        <Code
          code={`cfg.RequestTimeout = 15 * time.Second`}
        />
        <p>
          A request that exceeds the deadline is answered by the timeout
          middleware with a fixed{" "}
          <code className="font-mono text-[13px] text-zinc-200">503</code> body:{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            {`{"code":"INTERNAL_ERROR","message":"request timed out"}`}
          </code>
          .
        </p>
      </Section>
      <Section title="CORS">
        <KeyTable
          rows={[
            ["AllowedOrigins", "Explicit origin allowlist; \"*\" is accepted."],
            ["AllowedMethods", "Methods accepted on preflight responses."],
            ["AllowedHeaders", "Includes X-Auth-Type for bearer-mode clients."],
            ["TrustedProxies", "CIDR/IP allowlist of reverse proxies whose forwarding headers are trusted. Catch-all entries (0.0.0.0/0, ::/0, including the mapped ::ffff:0.0.0.0/96) are rejected at startup by Config.Validate."],
            ["TrustedProxyHeader", "Header (e.g. X-Forwarded-For) honored only from TrustedProxies; consumed by ratelimit.IPResolver across handler, OAuth, and CSRF."],
          ]}
        />
        <Code
          code={`// Configure allowed CORS origins and methods.
cfg.AllowedOrigins = []string{"https://app.example.com"}
cfg.AllowedMethods = []string{"GET", "POST", "DELETE", "OPTIONS"}`}
        />
      </Section>
      <Section title="Sessions & CSRF">
        <KeyTable
          rows={[
            ["Session.IdleTimeout (30m)", "Sliding window refreshed on activity."],
            ["Session.AbsoluteMaxAge (24h)", "Hard lifetime cap regardless of activity."],
            ["Session.DisableSessionCookieSecure (false)", "Zero value keeps Secure on session, CSRF, and GET-redirect OAuth state cookies (SameSite=None OAuth state cookies always stay Secure); true is for plain-HTTP local dev only."],
            ["Session.CookiePath (\"/\")", "Cookie Path for the session; it must cover the mounted /auth family. / and /auth are accepted; narrower values such as /auth/oauth are rejected with autherr.ErrSessionCookiePathInvalid."],
            ["CSRF.CookieMaxAge (24h)", "Lifetime of the Double Submit CSRF cookie."],
            ["Password.DisableEmailVerification (false)", "Zero value requires verified email for password login; unverified credentials yield no session. Set true to opt out (honored, logs a warning)."],
          ]}
        />
        <Code
          code={`// Shorten idle windows on shared devices; keep the absolute cap.
cfg.Session.IdleTimeout = 15 * time.Minute
cfg.Session.AbsoluteMaxAge = 12 * time.Hour`}
        />
        <Callout variant="warning" title="Migrating from a narrower cookie path">
          <p>
            A deployment that previously set a narrower{" "}
            <code className="font-mono text-[13px] text-zinc-200">Session.CookiePath</code>{" "}
            must expire the old cookie at its previous{" "}
            <code className="font-mono text-[13px] text-zinc-200">Path</code>{" "}
            (and{" "}
            <code className="font-mono text-[13px] text-zinc-200">Domain</code>,
            if set) or change{" "}
            <code className="font-mono text-[13px] text-zinc-200">Session.CookieName</code>.
            Otherwise the more-specific stale cookie shadows the new one on that
            route family until it expires.
          </p>
        </Callout>
        <p>
          <code className="font-mono text-[13px] text-zinc-200">OAuth.StateCookiePath</code>{" "}
          follows the same rule: it must cover{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth</code>, and
          validation fails with{" "}
          <code className="font-mono text-[13px] text-zinc-200">autherr.ErrOAuthStateCookiePathInvalid</code>{" "}
          otherwise.
        </p>
      </Section>
      <Section title="WebAuthn">
        <KeyTable
          rows={[
            ["WebAuthn.Enabled", "Enables WebAuthn / passkey registration and login."],
            ["WebAuthn.RPID", "Relying Party ID, e.g. \"example.com\"."],
            ["WebAuthn.RPDisplayName", "Human-readable Relying Party name."],
            ["WebAuthn.RPOrigins", "Allowed WebAuthn origins, e.g. \"https://example.com\"; wildcards are forbidden."],
            ["WebAuthn.ChallengeTTL (5m)", "Challenge lifetime; valid range 1m-30m."],
            ["WebAuthn.UserVerification (\"preferred\")", "Allowed values: \"preferred\" or \"required\"."],
          ]}
        />
        <p>
          See{" "}
          <Link href="/docs/passkeys" className="text-emerald-300 hover:underline">
            passkeys
          </Link>{" "}
          for the registration and login flows.
        </p>
      </Section>
      <Section title="Magic link">
        <KeyTable
          rows={[
            ["MagicLink.Enabled", "Enables passwordless magic link login."],
            ["MagicLink.TokenTTL (15m)", "Token lifetime; valid range 5m-60m."],
            ["MagicLink.RateLimitWindow (15m)", "Sliding window for magic link rate limiting."],
            ["MagicLink.RateLimitMax (5)", "Max requests per email within the window."],
            ["MagicLink.RateLimitIPMax (20)", "Max requests per IP within the window."],
          ]}
        />
        <p>
          See{" "}
          <Link href="/docs/magic-links" className="text-emerald-300 hover:underline">
            magic links
          </Link>{" "}
          for the initiation and verification flow.
        </p>
      </Section>
      <Section title="TOTP">
        <KeyTable
          rows={[
            ["TOTP.EncryptionKey", "AES-256 key encrypting TOTP secrets at rest."],
            ["TOTP.Issuer", "Issuer label embedded in otpauth provisioning URIs."],
            ["TOTP.ChallengeTokenTTL", "Lifetime of a 2FA login challenge token (10m)."],
            ["TOTP.MaxAttemptsPerWindow", "Rate-limit budget for code verification."],
          ]}
        />
      </Section>
      <Section title="Invalid values">
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            Zero <code className="font-mono text-[13px] text-zinc-200">BaseURL</code>{" "}
            and negative pool sizes are rejected by{" "}
            <code className="font-mono text-[13px] text-zinc-200">Validate</code>{" "}
            (and{" "}
            <code className="font-mono text-[13px] text-zinc-200">ValidateForExternalStore</code>{" "}
            when using an external{" "}
            <code className="font-mono text-[13px] text-zinc-200">db.CoreStore</code>
            ), mapping to{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.CodeInvalidConfig</code>.
          </li>
          <li>
            Unknown{" "}
            <code className="font-mono text-[13px] text-zinc-200">DatabaseType</code>{" "}
            values return{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.ErrDatabaseUnsupported</code>{" "}
            (
            <code className="font-mono text-[13px] text-zinc-200">DATABASE_UNSUPPORTED</code>
            ) — see{" "}
            <Link href="/docs/error-reference" className="text-emerald-300 hover:underline">
              error reference
            </Link>
            .
          </li>
          <li>
            Cookie-path failures surface as{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.ErrSessionCookiePathInvalid</code>{" "}
            or{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.ErrOAuthStateCookiePathInvalid</code>{" "}
            under{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.CodeInvalidConfig</code>.
          </li>
          <li>
            A{" "}
            <code className="font-mono text-[13px] text-zinc-200">RequestTimeout</code>{" "}
            outside 1s-60s fails validation.
          </li>
          <li>
            Rate-limit windows and{" "}
            <code className="font-mono text-[13px] text-zinc-200">RateLimit.CleanupTick</code>{" "}
            reject negative values with{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.ErrRateLimitWindowInvalid</code>{" "}
            (<code className="font-mono text-[13px] text-zinc-200">
              &quot;rate limit window and cleanup tick cannot be negative&quot;
            </code>
            ); zero values select defaults of{" "}
            <code className="font-mono text-[13px] text-zinc-200">15m</code> windows and a{" "}
            <code className="font-mono text-[13px] text-zinc-200">5m</code> cleanup tick.
          </li>
        </ul>
        <p>
          Redact connection strings in diagnostics with{" "}
          <code className="font-mono text-[13px] text-zinc-200">config.RedactURL</code>:
        </p>
        <Code
          code={`// Safe to log: credentials replaced before the string hits slog.
log.Info("connecting", "dsn", config.RedactURL(cfg.DatabaseURL))`}
        />
        <Callout variant="security" title="Redact before you log">
          <p>
            DSNs carry passwords. Route every connection string through{" "}
            <code className="font-mono text-[13px] text-zinc-200">config.RedactURL</code>{" "}
            (and MySQL DSNs through{" "}
            <code className="font-mono text-[13px] text-zinc-200">RedactMySQLDSN</code>)
            before logging, or credentials leak into log aggregation.
          </p>
        </Callout>
      </Section>
    </div>
  );
}
