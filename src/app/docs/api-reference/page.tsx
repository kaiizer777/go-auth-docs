import { Code, KeyTable, PageHeader, Section } from "@/components";

export default function ApiReference() {
  return (
    <div>
      <PageHeader
        kicker="Reference"
        title="API reference"
        lede="Public constructors and entry points per package, grouped for lookup. Tutorials stay on the guide pages."
      />
      <Section title="goauth">
        <KeyTable
          rows={[
            ["goauth.New(cfg)", "Boot with the default store wiring; returns *Auth."],
            ["goauth.NewWithDB(database, cfg)", "Boot on an existing *gorm.DB."],
            ["goauth.NewWithStore(store, cfg)", "Boot on a custom db.Store."],
          ]}
        />
      </Section>
      <Section title="config">
        <KeyTable
          rows={[
            ["config.DefaultConfig()", "Validated, secure-by-default Config."],
            ["config.RedactURL(rawURL)", "Redact credentials in PostgreSQL, MySQL DSN, and MongoDB URIs for logs."],
          ]}
        />
      </Section>
      <Section title="errors">
        <KeyTable
          rows={[
            ["errors.New(code, msg, cause)", "Construct a typed *Error."],
            ["errors.Wrap / WrapOverride", "Attach a cause with a default or forced code."],
            ["errors.WriteHTTP(w, err)", "Render a typed error with its Code HTTP status."],
          ]}
        />
      </Section>
      <Section title="email">
        <KeyTable
          rows={[
            ["email.Dispatcher", "Interface for verification and reset delivery."],
            ["email.NewAsyncDispatcher(opts, logger)", "Bounded async dispatcher with graceful shutdown."],
          ]}
        />
      </Section>
      <Section title="session">
        <KeyTable
          rows={[
            ["session.NewServiceWithStore(store, cfg)", "Construct the session Service."],
            ["CreateSession / GetSession", "Issue a session; look one up by raw ID."],
            ["InvalidateSession / InvalidateAllUserSessions", "Revoke one session or all of a user's sessions."],
            ["RotateSession(ctx, oldRawID, ip, ua)", "Fresh ID for the old raw token; returns (session, newRawID, err)."],
            ["ReadSessionCookie / ReadBearerToken", "Extract the raw 32-hex ID from exactly one transport."],
            ["SetSessionCookie / ClearSessionCookie", "Write or delete the session cookie."],
          ]}
        />
      </Section>
      <Section title="csrf">
        <KeyTable
          rows={[
            ["csrf.Middleware(cfg)", "Post-auth Double Submit with bearer exemption."],
            ["csrf.PreAuthMiddleware(cfg)", "Pre-auth Double Submit without bearer exemption."],
            ["csrf.GenerateToken / ValidToken", "Mint and shape-check a 64-hex CSRF token."],
            ["csrf.IssueCookie / ClearCookie", "Write or delete the CSRF cookie."],
          ]}
        />
      </Section>
      <Section title="ratelimit">
        <KeyTable
          rows={[
            ["ratelimit.NewLimiter(duration, max)", "Token-bucket limiter for a window."],
            ["ratelimit.Key / IPKey / AccountKey", "Bucket key helpers for IP and account scopes."],
            ["ratelimit.WriteRateLimitError(w, retryAfter)", "Render 429 with Retry-After."],
          ]}
        />
      </Section>
      <Section title="oauth">
        <KeyTable
          rows={[
            ["oauth.NewRegistry()", "Provider registry for login and linking."],
            ["oauth.SupportedProviders", "Google, GitHub, Microsoft, Apple, Facebook, Discord, X."],
            ["oauth.NewProvider(id, cfg)", "Build one provider from its config."],
          ]}
        />
      </Section>
      <Section title="totp">
        <KeyTable
          rows={[
            ["totp.GenerateBackupCodes()", "Mint single-use recovery codes."],
            ["totp.HashBackupCodes(codes)", "Hash codes for storage."],
            ["totp.VerifyAndConsumeBackupCode(stored, code)", "Verify and burn one code."],
          ]}
        />
      </Section>
      <Section title="Boot shapes">
        <Code
          tabs={[
            {
              label: "Default store",
              code: `cfg.DatabaseType = "postgres" // validated by cfg.Validate()
auth, err := goauth.New(cfg) // *Auth: handler, services, reference store
if err != nil {
    log.Fatal(err) // INVALID_CONFIG or DATABASE_* → fix before serving
}`,
            },
            {
              label: "Custom store",
              code: `// Any db.Store works: MySQL, MongoDB, or your own implementation.
auth, err := goauth.NewWithStore(myStore, cfg)
if err != nil {
    log.Fatal(err)
}`,
            },
          ]}
        />
      </Section>
      <Section title="db">
        <KeyTable
          rows={[
            ["db.Store", "Storage interface behind every adapter."],
            ["PostgreSQL / MySQL 8.0+ / MongoDB 6.0+", "Supported adapters over the same Store."],
          ]}
        />
      </Section>
    </div>
  );
}
