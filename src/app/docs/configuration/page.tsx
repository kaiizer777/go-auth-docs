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

// When supplying an external db.Store (e.g. goauth.NewWithStore or auth.NewWithStore),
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
            ["SessionIdleTimeout (30m)", "Sliding window refreshed on activity."],
            ["SessionAbsoluteMaxAge (24h)", "Hard lifetime cap regardless of activity."],
            ["SessionCookieSecure (true)", "Cookies require HTTPS by default; false is supported for plain-HTTP localhost only — unsafe anywhere else."],
            ["CSRFCookieMaxAge (24h)", "Lifetime of the Double Submit CSRF cookie."],
            ["RequireEmailVerification (true)", "DefaultConfig requires verified email for password login; unverified credentials yield no session. Set false to opt out (honored, logs a warning)."],
          ]}
        />
        <Code
          code={`// Shorten idle windows on shared devices; keep the absolute cap.
cfg.SessionIdleTimeout = 15 * time.Minute
cfg.SessionAbsoluteMaxAge = 12 * time.Hour`}
        />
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
        <p>
          Zero BaseURL and negative pool sizes are rejected by{" "}
          <code className="font-mono text-[13px] text-zinc-200">Validate</code>{" "}
          (and{" "}
          <code className="font-mono text-[13px] text-zinc-200">ValidateForExternalStore</code>{" "}
          when using an external{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.Store</code>
          ), mapping to{" "}
          <code className="font-mono text-[13px] text-zinc-200">autherr.CodeInvalidConfig</code>.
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
          . Redact connection strings in diagnostics with{" "}
          <code className="font-mono text-[13px] text-zinc-200">config.RedactURL</code>:
        </p>
        <Code
          code={`// Safe to log: credentials replaced before the string hits slog.
log.Info("connecting", "dsn", config.RedactURL(cfg.DatabaseURL))`}
        />
        <Callout variant="security" title="Redact before you log">
          <p>
            DSNs carry passwords. Route every connection string through
            config.RedactURL (and MySQL DSNs through RedactMySQLDSN) before
            logging, or credentials leak into log aggregation.
          </p>
        </Callout>
      </Section>
    </div>
  );
}
