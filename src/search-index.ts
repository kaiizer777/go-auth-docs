import { NAV_SECTIONS } from "@/nav";
import {
  prepareSearchIndex,
  slugifySectionTitle,
  type SearchLink,
} from "@/lib/docs-ui";

interface PageEnrichment {
  keywords: string[];
  sections?: { title: string; id?: string; blurb?: string; keywords?: string[] }[];
}

const PAGE_ENRICHMENTS: Record<string, PageEnrichment> = {
  "/docs/changelog": {
    keywords: [
      "changelog",
      "v0.6.0",
      "v0.5.0",
      "breaking",
      "migration",
      "upgrade",
      "resend",
      "MongoDB",
      "EmailHooks",
      "DatabaseTypeMongoDB",
      "TrustedProxies",
      "Argon2id",
      "TOTP",
      "v0.7.0",
      "RateLimiters",
      "CoreStore",
      "DisableEmailVerification",
      "DisableSessionCookieSecure",
      "DisableHSTS",
      "SessionIDFromContext",
      "PasskeyService",
      "MagicLinkService",
      "uuid.UUID",
      "WriteJSON",
    ],
    sections: [
      { title: "v0.7.0", blurb: "v0.7.0 release overview: breaking changes, notes, and upgrade path." },
      { title: "v0.7.0 breaking changes", blurb: "Seven breaking changes with old-to-new Go migration snippets." },
      { title: "v0.7.0 notes & fixes", blurb: "uuid.UUID decision and six patch fixes." },
      { title: "Upgrading from v0.6.0", blurb: "Step-by-step checklist for moving from v0.6.0 to v0.7.0." },
      { title: "v0.6.0", blurb: "v0.6.0 release overview: breaking changes and new surfaces." },
      { title: "v0.6.0 breaking changes", blurb: "Eight breaking topics with old-to-new migration snippets." },
      { title: "v0.6.0 added", blurb: "Passkeys, magic links, hooks, user management, audit logs, request timeout." },
      { title: "v0.6.0 fixed", blurb: "Grouped fixes: audit hardening, cookie hygiene, decoders, passkey, store parity." },
      { title: "Upgrading from v0.5.0", blurb: "Step-by-step checklist for moving from v0.5.0 to v0.6.0." },
      { title: "v0.5.0", blurb: "v0.5.0 release overview and breaking-change warning." },
      { title: "Breaking changes", blurb: "Eight breaking topics with old-to-new migration snippets." },
      { title: "Added", blurb: "Resend-verification endpoints added in v0.5.0." },
      { title: "Fixed", blurb: "Grouped fixes: duplicates, fencing, replay, rate-limit resets." },
      { title: "Upgrading from v0.4.0", blurb: "Step-by-step checklist for moving from v0.4.0 to v0.5.0." },
      { title: "Documentation site DX pass", blurb: "Audit findings and fixes from the docs-site DX pass." },
    ],
  },
  "/docs/installation": {
    keywords: ["go get", "module", "version", "postgres", "mysql", "mongodb", "install"],
    sections: [
      { title: "Prerequisites", blurb: "Go toolchain and supported database engines." },
      { title: "Point at a database", blurb: "Configure DSNs for PostgreSQL, MySQL, or MongoDB." },
    ],
  },
  "/docs/getting-started": {
    keywords: ["handler", "boot", "setup", "overview", "architecture", "goauth.NewWithStore"],
    sections: [
      { title: "What GO-Auth is", blurb: "Batteries-included Go authentication library." },
      { title: "First handler in thirty seconds", blurb: "Mount the auth router on net/http." },
    ],
  },
  "/docs/quickstart": {
    keywords: ["signup", "login", "mount", "minimal", "curl", "goauth.NewWithStore"],
    sections: [
      { title: "Minimal setup", blurb: "Minimal working Go server with GO-Auth." },
      { title: "First requests", blurb: "Test signup, login, and protected routes." },
    ],
  },
  "/docs/configuration": {
    keywords: ["DefaultConfig", "env", "pool", "cors", "timeout", "rate limit", "csrf"],
    sections: [
      { title: "Baseline", blurb: "Core DefaultConfig fields and secret requirements." },
      { title: "Connection pool", blurb: "MaxOpenConns, MaxIdleConns, and lifetime tuning." },
      { title: "CORS", blurb: "Allowed origins, credentials, and preflight headers." },
      { title: "Sessions & CSRF", blurb: "Cookie flags, idle/absolute timeouts, and CSRF secret." },
      { title: "TOTP", blurb: "Issuer name, period, skew, and backup code count." },
    ],
  },
  "/docs/auth-flows": {
    keywords: [
      "signup",
      "verify",
      "login",
      "password reset",
      "logout",
      "revoke",
      "pkce",
      "totp",
      "AuthProvider",
      "useAuth",
    ],
    sections: [
      { title: "Signup to session", blurb: "Account creation, email verification, and session minting." },
      { title: "Login with a TOTP challenge", blurb: "Two-step challenge flow when 2FA is enabled." },
      { title: "OAuth callback to session", blurb: "State verification, code exchange, and session issue." },
      { title: "Password reset end to end", blurb: "Anti-enumeration request, token check, and rotation." },
      {
        title: "React full-stack integration",
        blurb: "AuthProvider, useAuth, and protected client flows.",
        keywords: ["AuthProvider", "useAuth", "react", "client", "session"],
      },
    ],
  },
  "/docs/sessions": {
    keywords: ["cookie", "bearer", "token", "rotation", "revoke", "logout", "timeout", "128-bit"],
    sections: [
      { title: "Transports and binding", blurb: "HttpOnly cookie vs Authorization Bearer transport." },
      { title: "Timeouts", blurb: "Idle sliding window and absolute session lifetime." },
      { title: "Minting a session", blurb: "Create and bind a new session after authentication." },
      {
        title: "Logout, revoke, rotate — which to use",
        blurb: "Single-session logout vs full revocation vs privilege rotation.",
      },
      { title: "Protecting a handler", blurb: "Extract authenticated identity inside handlers." },
      { title: "React active-sessions UI", blurb: "List and revoke active sessions in React." },
    ],
  },
  "/docs/email-claims": {
    keywords: [
      "email",
      "claims",
      "verification",
      "password reset",
      "anti-enumeration",
      "dispatcher",
      "EmailDispatcher",
      "NewAsyncDispatcher",
      "CodeEmailDispatchFailed",
      "CodeEmailDispatchTimeout",
      "normalization",
      "backfill",
    ],
    sections: [
      { title: "Email Hooks & Payloads", blurb: "Verification and password reset hook contracts." },
      { title: "Async Dispatcher & Graceful Shutdown", blurb: "Non-blocking delivery queue and drain." },
      { title: "Claimed Emails & Normalization", blurb: "Canonical email uniqueness and collision rules." },
      { title: "Anti-Enumeration Parity & Unverified Recovery", blurb: "Constant-shape responses and recovery." },
    ],
  },
  "/docs/oauth": {
    keywords: [
      "google",
      "github",
      "discord",
      "apple",
      "microsoft",
      "pkce",
      "state",
      "callback",
      "OAuthCallback",
      "409 OAUTH_ACCOUNT_LINK_CONFLICT",
    ],
    sections: [
      { title: "Flow defenses", blurb: "PKCE S256, cryptographic state, and verified-email linking." },
      { title: "Core configuration & secrets", blurb: "Provider credentials and redirect URIs." },
      { title: "Registering providers", blurb: "Mount OAuth providers on the auth router." },
      {
        title: "Full-stack integration",
        blurb: "OAuthCallback route and React sign-in buttons.",
        keywords: ["OAuthCallback", "react", "pkce", "callback"],
      },
    ],
  },
  "/docs/oauth/google": {
    keywords: ["google", "oauth", "oidc", "userinfo", "pkce", "409 OAUTH_ACCOUNT_LINK_CONFLICT"],
    sections: [
      { title: "Console setup & endpoints", blurb: "Google Cloud OAuth client and redirect URIs." },
      { title: "Configuration", blurb: "ProviderConfig client ID, secret, and scopes." },
      { title: "UserInfo payload", blurb: "Normalized claims from Google UserInfo." },
    ],
  },
  "/docs/oauth/github": {
    keywords: ["github", "oauth", "hidden email", "emails api", "pkce"],
    sections: [
      { title: "Console setup & endpoints", blurb: "GitHub OAuth App setup and callback URL." },
      { title: "Configuration", blurb: "ProviderConfig client ID, secret, and user:email scope." },
      { title: "Security & hidden-email resolution", blurb: "Resolve primary verified private emails." },
    ],
  },
  "/docs/oauth/apple": {
    keywords: ["apple", "sign in with apple", "es256", "id_token", "form_post", "private relay"],
    sections: [
      { title: "Console setup & endpoints", blurb: "Apple Services ID, key ID, and team ID." },
      { title: "Configuration", blurb: "ProviderConfig private key and form_post callback." },
      { title: "ID token claims", blurb: "Verify Apple RS256 ID token and relay emails." },
    ],
  },
  "/docs/oauth/microsoft": {
    keywords: ["microsoft", "entra id", "azure ad", "noauth", "oidc", "MicrosoftConfig"],
    sections: [
      { title: "Console setup & endpoints", blurb: "Microsoft Entra ID app registration and tenant." },
      { title: "Configuration (config.MicrosoftConfig)", blurb: "Tenant, client ID, and secret settings." },
      { title: "Security: nOauth defense", blurb: "Prevent cross-tenant unverified email spoofing." },
    ],
  },
  "/docs/oauth/x": {
    keywords: ["x", "twitter", "oauth", "pkce", "XConfig"],
    sections: [
      { title: "Console setup & endpoints", blurb: "X Developer Portal OAuth 2.0 app setup." },
      { title: "Configuration (config.XConfig)", blurb: "Client ID, secret, and PKCE scopes." },
      { title: "Security & edge cases", blurb: "Handling missing email claims on X." },
    ],
  },
  "/docs/oauth/facebook": {
    keywords: ["facebook", "meta", "oauth", "debug_token", "FacebookConfig"],
    sections: [
      { title: "Console setup & endpoints", blurb: "Meta for Developers app and OAuth redirect." },
      { title: "Configuration (config.FacebookConfig)", blurb: "App ID, secret, and graph fields." },
      { title: "Token inspection & profile payload", blurb: "Verify token app_id and graph claims." },
    ],
  },
  "/docs/oauth/discord": {
    keywords: ["discord", "oauth", "identify", "email", "DiscordConfig"],
    sections: [
      { title: "Console setup & endpoints", blurb: "Discord Developer Portal OAuth2 credentials." },
      { title: "Configuration (config.DiscordConfig)", blurb: "Client ID, secret, and scopes." },
      { title: "User payload", blurb: "Verified email and Discord user ID mapping." },
    ],
  },
  "/docs/totp": {
    keywords: ["2fa", "mfa", "rfc 6238", "authenticator", "qr", "backup codes", "challenge"],
    sections: [
      { title: "Parameters", blurb: "SHA-1/256, 6 digits, 30s period, and clock skew." },
      { title: "Login interception", blurb: "Pending challenge token before full session issuance." },
      { title: "Lifecycle walkthrough", blurb: "Enroll, confirm, verify, and regenerate backup codes." },
      { title: "React 2FA integration", blurb: "QR enrollment and TOTP challenge UI in React." },
      { title: "Rate limits and replay", blurb: "Single-use code window and brute-force lockout." },
    ],
  },
  "/docs/key-management": {
    keywords: [
      "SecretSealer",
      "TokenSealer",
      "RewrapSecrets",
      "keyring",
      "aead",
      "aes-gcm",
      "key rotation",
      "crypto",
    ],
    sections: [
      { title: "Keyring Format & Parsing", blurb: "Versioned key IDs and base64 keyring syntax." },
      { title: "Envelope Format & AAD Domain Separation", blurb: "Authenticated encryption envelopes." },
      {
        title: "SecretSealer vs TokenSealer",
        blurb: "Separate sealing domains for TOTP secrets and tokens.",
        keywords: ["SecretSealer", "TokenSealer"],
      },
      {
        title: "TOTP Crypto Composition & Key Rotation",
        blurb: "Zero-downtime rotation with RewrapSecrets.",
        keywords: ["RewrapSecrets", "rotation", "totp"],
      },
    ],
  },
  "/docs/middleware": {
    keywords: [
      "RequireAuth",
      "CSRF",
      "double submit",
      "security headers",
      "CORS",
      "http.Handler",
    ],
    sections: [
      {
        title: "RequireAuth & context helpers",
        blurb: "Reject unauthenticated requests with 401 and read user context.",
        keywords: ["RequireAuth", "context", "401"],
      },
      { title: "CSRF Double Submit", blurb: "X-CSRF-Token header and signed cookie validation." },
      { title: "SecurityHeaders & CORS", blurb: "HSTS, X-Frame-Options, nosniff, and CORS policy." },
      { title: "Wiring order", blurb: "Recommended middleware composition order." },
      { title: "Typed React CSRF client", blurb: "Fetch wrapper that attaches X-CSRF-Token." },
    ],
  },
  "/docs/rate-limiting": {
    keywords: [
      "ratelimit",
      "429",
      "Retry-After",
      "sliding window",
      "limiter",
      "proxy",
      "X-Forwarded-For",
    ],
    sections: [
      { title: "Limiter Lifecycle & Defaults", blurb: "Per-IP and per-route sliding window defaults." },
      { title: "Key Helpers & Proxy Caveats", blurb: "Trusted proxy headers and client IP extraction." },
      { title: "Handler Wiring & Custom Backends", blurb: "Attach limiters or implement Redis stores." },
      { title: "HTTP 429 Responses & Retry-After", blurb: "Standard 429 envelope and Retry-After header." },
      { title: "React Client: 429 Retry-After Countdown", blurb: "Surface cooldown timers in React forms." },
    ],
  },
  "/docs/database": {
    keywords: [
      "db.Store",
      "TOTPStore",
      "TOTPSecret",
      "TOTPSecretStore",
      "OAuthLinkStore",
      "OAuthTokenGrantStore",
      "postgresql",
      "postgres",
      "mysql",
      "mongodb",
      "migrations",
      "adapter",
      "501 TRANSACTION_UNSUPPORTED",
    ],
    sections: [
      { title: "Storage abstraction", blurb: "Unified db.Store interface across SQL and MongoDB." },
      { title: "Engines", blurb: "Supported PostgreSQL 16, MySQL 8, and MongoDB 6 engines." },
      { title: "Transactions at the boundary", blurb: "Atomic multi-step mutations across adapters." },
      { title: "Errors", blurb: "Database connection and constraint error mapping." },
    ],
  },
  "/docs/database/postgres": {
    keywords: ["postgres", "postgresql", "pgx", "migrations", "for update", "pool"],
    sections: [
      { title: "Driver & connection setup", blurb: "Configure pgx/stdlib DSN and driver." },
      { title: "Connection pool defaults", blurb: "Pool sizing and connection lifetimes." },
      { title: "Row locking & concurrency", blurb: "SELECT FOR UPDATE and unique constraints." },
      { title: "Migrations 000001–000019", blurb: "Embedded SQL migration sequence." },
    ],
  },
  "/docs/database/mysql": {
    keywords: ["mysql", "innodb", "repeatable read", "migrations", "collation"],
    sections: [
      { title: "DSN & driver setup", blurb: "go-sql-driver/mysql DSN with parseTime=true." },
      { title: "InnoDB collations & REPEATABLE READ locking", blurb: "Case sensitivity and lock behavior." },
      { title: "Migrations 000001–000019", blurb: "MySQL 8.0+ schema migrations." },
    ],
  },
  "/docs/database/mongodb": {
    keywords: [
      "mongodb",
      "MongoDBConfig",
      "replica set",
      "EnsureIndexes",
      "501 TRANSACTION_UNSUPPORTED",
    ],
    sections: [
      { title: "Connection & MongoDBConfig", blurb: "URI, database name, and client options." },
      {
        title: "Replica-set transactions",
        blurb: "Why standalone MongoDB returns 501 TRANSACTION_UNSUPPORTED.",
        keywords: ["501 TRANSACTION_UNSUPPORTED", "replica set", "transactions"],
      },
      { title: "Collections & EnsureIndexes", blurb: "Required unique and TTL indexes." },
    ],
  },
  "/docs/endpoints/core": {
    keywords: ["http", "routes", "rest", "json", "signup", "login", "session", "health", "csrf"],
    sections: [
      { title: "Route summary", blurb: "Complete table of core auth and session endpoints." },
      { title: "CSRF & wire error contracts", blurb: "Required CSRF headers and JSON error envelope." },
      { title: "POST /auth/signup", id: "signup", blurb: "Create account and trigger email verification." },
      { title: "POST /auth/login", id: "login", blurb: "Authenticate credentials or return TOTP challenge." },
      { title: "POST /auth/verify/resend", id: "verify-resend", blurb: "Rotate verification token; generic 200 for unknown or verified accounts." },
      { title: "GET /auth/session", id: "get-session", blurb: "Inspect active authenticated session." },
    ],
  },
  "/docs/endpoints/oauth-totp": {
    keywords: ["oauth", "callback", "totp", "enroll", "confirm", "verify", "backup", "2fa"],
    sections: [
      { title: "Route summary", blurb: "OAuth initiation, callback, and TOTP endpoints." },
      { title: "GET /auth/oauth/{provider}", id: "oauth-start", blurb: "Start PKCE and state-protected OAuth redirect." },
      { title: "GET/POST /auth/oauth/{provider}/callback", id: "oauth-callback", blurb: "Exchange code and mint session." },
      { title: "POST /auth/totp/enroll", id: "totp-enroll", blurb: "Generate TOTP secret and otpauth URI." },
      { title: "POST /auth/totp/verify", id: "totp-verify", blurb: "Complete pending TOTP login challenge." },
    ],
  },
  "/docs/endpoints/passkeys": {
    keywords: [
      "passkeys",
      "/auth/passkeys",
      "register",
      "login",
      "credential",
      "CSRF",
      "rate limit",
    ],
    sections: [
      { title: "Route summary" },
      { title: "CSRF & auth rules", id: "csrf-auth-rules" },
      { title: "POST /auth/passkeys/register/begin", id: "register-begin" },
      { title: "POST /auth/passkeys/register/finish", id: "register-finish" },
      { title: "GET /auth/passkeys", id: "list-passkeys" },
      { title: "DELETE /auth/passkeys/{id}", id: "delete-passkey" },
      { title: "POST /auth/passkeys/login/begin", id: "login-begin" },
      { title: "POST /auth/passkeys/login/finish", id: "login-finish" },
      { title: "Response shapes" },
      { title: "Input handling" },
      { title: "Rate limits" },
      { title: "Errors" },
    ],
  },
  "/docs/endpoints/magic-links": {
    keywords: [
      "magic link",
      "/auth/magic-link",
      "verify",
      "TOTP handoff",
      "CSRF",
      "rate limit",
    ],
    sections: [
      { title: "Route summary" },
      { title: "CSRF & auth rules", id: "csrf-auth-rules" },
      { title: "POST /auth/magic-link", id: "initiate" },
      { title: "GET /auth/magic-link/verify", id: "verify-landing" },
      { title: "POST /auth/magic-link/verify", id: "verify" },
      { title: "TOTP handoff" },
      { title: "Rate limits" },
      { title: "Errors" },
    ],
  },
  "/docs/endpoints/user": {
    keywords: [
      "user",
      "/auth/user",
      "GET",
      "PATCH",
      "DELETE",
      "CSRF",
      "profile",
      "account deletion",
    ],
    sections: [
      { title: "Route summary" },
      { title: "CSRF & auth rules", id: "csrf-auth-rules" },
      { title: "GET /auth/user", id: "get-user" },
      { title: "PATCH /auth/user", id: "update-user" },
      { title: "DELETE /auth/user", id: "delete-user" },
      { title: "Rate limits" },
      { title: "Errors" },
    ],
  },
  "/docs/endpoints/audit-logs": {
    keywords: ["audit", "/auth/audit-logs", "limit", "offset", "privacy"],
    sections: [
      { title: "Route summary" },
      { title: "CSRF & auth rules", id: "csrf-auth-rules" },
      { title: "GET /auth/audit-logs", id: "list-audit-logs" },
      { title: "Query parameters" },
      { title: "Response" },
      { title: "Rate limits" },
    ],
  },
  "/docs/error-reference": {
    keywords: [
      "autherr",
      "ErrCode",
      "status",
      "401",
      "403",
      "409 OAUTH_ACCOUNT_LINK_CONFLICT",
      "429",
      "501 TRANSACTION_UNSUPPORTED",
      "json",
      "wire",
      "envelope",
    ],
    sections: [
      { title: "Wire envelope", blurb: "Standard JSON error code, message, and request ID shape." },
      { title: "Auth & sessions", blurb: "Invalid credentials, expired session, and unverified email codes." },
      { title: "Security", blurb: "CSRF mismatch, rate limit exceeded, and forbidden codes." },
      {
        title: "OAuth",
        blurb: "409 OAUTH_ACCOUNT_LINK_CONFLICT, state mismatch, and provider errors.",
        keywords: ["409 OAUTH_ACCOUNT_LINK_CONFLICT", "oauth", "state"],
      },
      { title: "TOTP", blurb: "Invalid TOTP code, challenge expired, and replay errors." },
    ],
  },
  "/docs/api-reference/core": {
    keywords: [
      "goauth.NewWithStore",
      "goauth",
      "config",
      "ValidateForExternalStore",
      "handler",
      "WithPinger",
      "autherr",
      "DefaultConfig",
      "godoc",
    ],
    sections: [
      {
        title: "goauth — Root facade",
        blurb: "goauth.NewWithStore constructor, Handler, and lifecycle methods.",
        keywords: ["goauth.NewWithStore", "facade", "handler"],
      },
      { title: "config — Configuration & redaction", blurb: "DefaultConfig, ValidateForExternalStore, and secret redaction." },
      { title: "handler — Router, options & middleware", blurb: "Pure-assembler handler.New, WithPinger, and middleware." },
      { title: "autherr — Typed errors & HTTP mapping", blurb: "autherr.Code constants, stdlib errors.Is/As/Unwrap, and HTTP mapping." },
    ],
  },
  "/docs/api-reference/identity": {
    keywords: ["auth", "EmailDispatcher", "session", "oauth", "OAuthUser", "ProviderRegistry", "totp", "email", "godoc"],
    sections: [
      { title: "auth — Core authentication", blurb: "Signup, login, verification, and password reset." },
      { title: "session — Sessions, cookies & bearer", blurb: "Session manager and context helpers." },
      { title: "oauth — Providers, registry, PKCE & OIDC", blurb: "Provider interface and registry." },
      { title: "totp — Two-factor authentication", blurb: "Enrollment, verification, and backup codes." },
      { title: "email — Hooks & async dispatcher", blurb: "Hook signatures and async mail worker." },
    ],
  },
  "/docs/api-reference/security-storage": {
    keywords: [
      "csrf",
      "ratelimit",
      "crypto",
      "db.Store",
      "GormStore",
      "TOTPStore",
      "TOTPSecret",
      "TOTPSecretStore",
      "OAuthLinkStore",
      "OAuthTokenGrantStore",
      "SecretSealer",
      "TokenSealer",
      "RewrapSecrets",
      "RequireAuth",
    ],
    sections: [
      { title: "csrf — Double Submit Cookie protection", blurb: "CSRF middleware and token helpers." },
      { title: "ratelimit — Sliding-window limiter", blurb: "Limiter interface and key extractors." },
      {
        title: "crypto — Keyrings, AEAD sealers & Argon2id",
        blurb: "SecretSealer, TokenSealer, RewrapSecrets, and Argon2id.",
        keywords: ["SecretSealer", "TokenSealer", "RewrapSecrets", "argon2id"],
      },
      { title: "db — Store abstraction, adapters & backfill", blurb: "db.Store and engine adapters." },
    ],
  },
  "/docs/faq": {
    keywords: [
      "questions",
      "troubleshoot",
      "v0.3.0",
      "upgrade",
      "migration",
      "autherr",
      "429",
      "404",
      "501 TRANSACTION_UNSUPPORTED",
      "csrf",
      "bearer",
      "mongodb",
    ],
    sections: [
      {
        title: "What changed when upgrading from v0.2.0 to v0.3.0?",
        blurb: "autherr rename, EmailDispatcher, (Service, error) constructors, and pure-assembler handlers.",
      },
      {
        title: "What changed when upgrading from v0.4.0 to v0.5.0?",
        blurb: "Breaking v0.5.0 changes summarized; full migration notes on the changelog page.",
      },
      {
        title: "What changed when upgrading from v0.5.0 to v0.6.0?",
        blurb: "Breaking v0.6.0 changes: removed /api/auth and /sessions routes, cookie paths, TOTP construction; full notes on the changelog page.",
      },
      {
        title: "Why does go-auth expose uuid.UUID instead of string?",
        blurb: "Why github.com/google/uuid v1.6.0 is retained for v1 with uuid.Nil as the unset sentinel.",
      },
    ],
  },
  "/docs/testing": {
    keywords: ["go test", "integration", "unit", "postgres", "matrix", "httptest"],
    sections: [
      { title: "Unit suites", blurb: "Fast in-memory tests for tokens, TOTP, and config." },
      { title: "Integration (real PostgreSQL)", blurb: "Database-backed integration test suite." },
      { title: "Cross-engine matrix", blurb: "Run parity tests across Postgres, MySQL, and MongoDB." },
      { title: "Security regression", blurb: "CSRF, timing, and anti-enumeration checks." },
    ],
  },
  "/docs/core-auth": {
    keywords: [
      "argon2id",
      "password",
      "hash",
      "reset",
      "verification",
      "enumeration",
      "goauth.Auth",
      "NewWithStore",
      "OAuthService",
      "TOTPService",
      "WithOAuthProvider",
      "WithOAuthRegistry",
      "ValidateForExternalStore",
    ],
    sections: [
      {
        title: "Facade (goauth.Auth)",
        blurb: "Top-level facade with OAuthService(), TOTPService(), and goauth.Option.",
      },
    ],
  },
  "/docs/security": {
    keywords: ["threat model", "csrf", "rate limit", "hsts", "constant time", "headers"],
  },
  "/docs/infra": {
    keywords: ["pool", "postgres", "mysql", "mongodb", "facade", "handler"],
  },
  "/docs/email": {
    keywords: [
      "smtp",
      "callback",
      "mailer",
      "verification",
      "reset",
      "dispatcher",
      "EmailDispatcher",
      "NewAsyncDispatcher",
      "CodeEmailDispatchFailed",
      "CodeEmailDispatchTimeout",
    ],
  },
  "/docs/errors": {
    keywords: ["autherr", "autherr.WriteJSON", "errors.Is", "wrap", "leak", "wire format", "status code"],
  },
  "/docs/passkeys": {
    keywords: [
      "passkey",
      "webauthn",
      "credential",
      "discoverable",
      "challenge",
      "attestation",
      "assertion",
      "clone detection",
      "sign count",
      "rate limit",
    ],
    sections: [
      { title: "Ceremony mechanics", blurb: "Challenge lifecycle, attestation, assertion, and sign-count checks." },
      { title: "Setup & Wiring", blurb: "Mount the routes, set RPID and origins, build the service." },
      { title: "Client Integration", blurb: "WebAuthn JSON conversion and React ceremony calls." },
      { title: "Endpoints", blurb: "Registration, login, and credential management routes." },
      { title: "Rate limits", blurb: "Limiter defaults for ceremony and credential routes." },
      { title: "Audit and hooks", blurb: "Security events and hooks emitted by passkey flows." },
    ],
  },
  "/docs/passkeys/setup-wiring": {
    keywords: [
      "passkey",
      "webauthn",
      "RPID",
      "RP origins",
      "passkey.NewService",
      "handler",
      "rate limiter",
      "configuration",
    ],
    sections: [
      { title: "Handler and root wiring", blurb: "Mount passkey routes and construct the service from the root." },
      { title: "Configuration", blurb: "RPID, RP origins, challenge TTL, and user-verification settings." },
      { title: "Service construction", blurb: "passkey.NewService and its store dependencies." },
    ],
  },
  "/docs/passkeys/client-integration": {
    keywords: [
      "passkey",
      "webauthn",
      "client",
      "browser",
      "PublicKeyCredential",
      "base64url",
      "React",
    ],
    sections: [
      { title: "Response shapes", blurb: "Per-route JSON bodies, linked from the endpoint reference." },
      { title: "Input handling", blurb: "Body caps, strict decoding, and path parameter parsing." },
      { title: "Browser integration", blurb: "WebAuthn JSON conversion and the React ceremony calls." },
    ],
  },
  "/docs/magic-links": {
    keywords: [
      "magic link",
      "magiclink",
      "passwordless",
      "email",
      "token",
      "anti-enumeration",
      "TOTP handoff",
      "rate limit",
    ],
    sections: [
      { title: "Flow at a glance", blurb: "Initiate, land, exchange the fragment, and verify." },
      { title: "Anti-enumeration", blurb: "Constant-shape initiation regardless of account existence." },
      { title: "Token lifecycle", blurb: "Single-use hashed token issuance and consumption." },
    ],
  },
  "/docs/magic-links/setup-wiring": {
    keywords: [
      "magiclink",
      "magic link",
      "magiclink.NewService",
      "handler",
      "token TTL",
      "rate limit",
      "EmailHooks",
      "MagicLinkEmailPayload",
    ],
    sections: [
      { title: "Handler and root wiring", blurb: "Mount magic-link routes and construct the service from the root." },
      { title: "Referenced domain types", blurb: "Reused user, session, and token models." },
      { title: "Configuration", blurb: "Token TTL and per-email / per-IP rate-limit settings." },
      { title: "Service wiring", blurb: "magiclink.NewService and its dependencies." },
      { title: "Email delivery", blurb: "MagicLinkEmailPayload and the email hooks." },
    ],
  },
  "/docs/magic-links/landing-client-flow": {
    keywords: [
      "magic link",
      "landing",
      "fragment exchange",
      "verify",
      "TOTP handoff",
      "rate limit",
      "hooks",
      "audit",
    ],
    sections: [
      { title: "Endpoints", blurb: "Route table, CSRF rules, and request/response shapes." },
      { title: "Client exchange contract", blurb: "Token-free landing shell and browser fragment exchange." },
      { title: "TOTP handoff", blurb: "Challenge response returned instead of a session." },
      { title: "Rate limits", blurb: "Limiter keys, defaults, and the verify budget." },
      { title: "Hooks and audit", blurb: "Events emitted on request, verify, and failure." },
    ],
  },
  "/docs/user-management": {
    keywords: [
      "user",
      "profile",
      "account deletion",
      "PATCH /auth/user",
      "DELETE /auth/user",
      "email change",
      "credential_version",
      "session revocation",
      "rate limit",
    ],
    sections: [
      { title: "Handler and root wiring", blurb: "Mount GET/PATCH/DELETE /auth/user and construct the service." },
      { title: "Referenced domain types", blurb: "db.UserView and the related model types." },
      { title: "Endpoints", blurb: "Profile read, update, and account deletion routes." },
      { title: "Service", blurb: "user.NewService and its store dependencies." },
      { title: "Profile update", blurb: "Email change with normalization and session revocation." },
      { title: "Account deletion", blurb: "Transactional removal of the user and all auth state." },
      { title: "Rate limits", blurb: "Per-user and per-IP limiters on both mutations." },
      { title: "Audit", blurb: "Audit events written inside the mutation transaction." },
      { title: "Client Integration", blurb: "React profile form, email-change invalidation, deletion." },
    ],
  },
  "/docs/user-management/client-integration": {
    keywords: [
      "user",
      "client",
      "CSRF",
      "React",
      "PATCH /auth/user",
      "DELETE /auth/user",
      "session invalidation",
      "profile form",
    ],
    sections: [
      { title: "CSRF and credentials", blurb: "Bootstrap the CSRF token and send credentials on mutations." },
      { title: "Update profile form (React)", blurb: "Strict JSON PATCH from the React profile form." },
      { title: "Session invalidation after an email change", blurb: "Email change logs the user out everywhere." },
      { title: "Deleting the account from the client", blurb: "DELETE /auth/user and local state cleanup." },
      { title: "Errors in the client", blurb: "401, CSRF, validation, and conflict branching." },
    ],
  },
  "/docs/hooks": {
    keywords: [
      "hooks",
      "Hooks",
      "Dispatcher",
      "blocking",
      "non-blocking",
      "callback",
      "event",
      "best-effort",
    ],
    sections: [
      { title: "Overview", blurb: "What lifecycle hooks emit and where they fire." },
      { title: "Modes", blurb: "Blocking versus bounded non-blocking dispatch." },
      { title: "Wiring", blurb: "Construct the dispatcher and pass it into options." },
      { title: "Where detail lives", blurb: "Pointer to the hooks reference page." },
    ],
  },
  "/docs/hooks/reference": {
    keywords: [
      "hooks",
      "Hooks",
      "Event",
      "Func",
      "Dispatcher",
      "blocking",
      "non-blocking",
      "security",
    ],
    sections: [
      { title: "Event and callback types", blurb: "Event payload and the callback signatures." },
      { title: "Handler and root wiring", blurb: "The handler receives the dispatcher; the root constructs it." },
      { title: "Dispatcher behavior", blurb: "Queueing, worker pool, and timeout defaults." },
      { title: "Security", blurb: "Event metadata carries no secrets." },
    ],
  },
  "/docs/audit-logs": {
    keywords: [
      "audit",
      "audit logs",
      "GET /auth/audit-logs",
      "limit",
      "offset",
      "rate limit",
      "privacy",
      "truncation",
    ],
    sections: [
      { title: "Overview", blurb: "What the audit log records and who reads it." },
      { title: "Wiring", blurb: "Mount GET /auth/audit-logs and construct the service." },
      { title: "Referenced domain types", blurb: "db.AuditLog and the query/response types." },
      { title: "Listing endpoint", blurb: "Session- and CSRF-protected listing route." },
      { title: "Validation and bounds", blurb: "Entry validation and offset clamping." },
      { title: "Rate limits", blurb: "Per-user and per-IP limiters on listing." },
      { title: "Privacy", blurb: "UTF-8-safe truncation with no secrets or full addresses." },
    ],
  },
};

function buildSearchIndex(): SearchLink[] {
  const entries: SearchLink[] = [];

  for (const group of NAV_SECTIONS) {
    for (const link of group.links) {
      const extra = PAGE_ENRICHMENTS[link.href];
      entries.push({
        href: link.href,
        label: link.label,
        section: group.title,
        blurb: link.blurb,
        keywords: extra?.keywords,
      });

      if (extra?.sections) {
        for (const sub of extra.sections) {
          entries.push({
            href: `${link.href}#${sub.id ?? slugifySectionTitle(sub.title)}`,
            label: sub.title,
            section: group.title,
            parentLabel: link.label,
            blurb: sub.blurb,
            keywords: sub.keywords ?? extra.keywords,
          });
        }
      }
    }
  }

  return entries;
}

export const SEARCH_INDEX: SearchLink[] = buildSearchIndex();
export const PREPARED_SEARCH_INDEX = prepareSearchIndex(SEARCH_INDEX);

const QUICK_HREFS = [
  "/docs/quickstart",
  "/docs/configuration",
  "/docs/auth-flows",
  "/docs/endpoints/core",
  "/docs/error-reference",
];

export const QUICK_SUGGESTIONS: SearchLink[] = QUICK_HREFS.map((href) =>
  SEARCH_INDEX.find((entry) => entry.href === href),
).filter((entry): entry is SearchLink => entry !== undefined);
