import { KeyTable, PageHeader, Section } from "@/components";

export default function Configuration() {
  return (
    <div>
      <PageHeader
        kicker="Getting started"
        title="Configuration"
        lede="Everything flows through config.Config with validated, secure-by-default values from DefaultConfig()."
      />
      <Section title="Connection pool">
        <KeyTable
          rows={[
            ["MaxOpenConns (25)", "Ceiling on open database connections."],
            ["MaxIdleConns (10)", "Idle connections kept warm in the pool."],
            ["ConnMaxLifetime (1h)", "Maximum age of a pooled connection."],
            ["ConnMaxIdleTime (30m)", "Maximum idle time before a connection is closed."],
          ]}
        />
      </Section>
      <Section title="CORS">
        <KeyTable
          rows={[
            ["AllowedOrigins", "Explicit allowlist; wildcards are rejected."],
            ["AllowedMethods", "Methods accepted on preflight responses."],
            ["AllowedHeaders", "Includes X-Auth-Type for bearer-mode clients."],
            ["AllowCredentials", "Enables credentialed cross-origin calls."],
          ]}
        />
      </Section>
      <Section title="Sessions & CSRF">
        <KeyTable
          rows={[
            ["SessionIdleTimeout (30m)", "Sliding window refreshed on activity."],
            ["SessionAbsoluteMaxAge (24h)", "Hard lifetime cap regardless of activity."],
            ["SessionCookieSecure (true)", "Cookies require HTTPS by default."],
            ["CSRFCookieMaxAge (24h)", "Lifetime of the Double Submit CSRF cookie."],
          ]}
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
    </div>
  );
}
