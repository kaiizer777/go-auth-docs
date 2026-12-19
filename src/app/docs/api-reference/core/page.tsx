import Link from "next/link";
import {
  Callout,
  Code,
  EndpointTable,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export default function CoreApiReferencePage() {
  return (
    <div>
      <PageHeader
        kicker="API Reference"
        title="Core & config"
        lede="Root facade, runtime configuration, HTTP handler wiring, middleware, context helpers, and typed error serialization across goauth, config, handler, hooks, and autherr."
      />

      <Section title="goauth — Root facade">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth
          </code>
          . The root package validates configuration, resolves{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            GOAUTH_TOKEN_KEK
          </code>{" "}
          when unset in config, wires all services and rate limiters, and
          exposes an{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            *Auth
          </code>{" "}
          handle.
        </p>

        <Code
          filename="goauth.go"
          code={`type Auth struct {
    // All fields are unexported in v0.7.0; use the fail-closed accessors below.
    store          db.CoreStore
    handler        http.Handler
    authSvc        auth.Service
    sessionSvc     session.Service
    userSvc        user.Service
    auditSvc       audit.Service
    passkeySvc     passkey.Service
    magicLinkSvc   magiclink.Service
    oauth          oauth.Service
    totp           totp.Service
    sessionHandler *handler.SessionHandler
}

type Option func(*options)
func WithOAuthProvider(p oauth.Provider) Option
func WithOAuthRegistry(r oauth.Registry) Option
func WithHooks(h hooks.Hooks) Option
func WithHookMode(m hooks.Mode) Option
func WithRateLimiters(l ratelimit.RateLimiters) Option
func NewWithStore(store db.CoreStore, cfg config.Config, opts ...Option) (*Auth, error)

// github.com/google/uuid (uuid.UUID v1.6.0) is the committed v1 identifier
// type; uuid.Nil is the unset sentinel.`}
        />

        <p>
          The service and handler accessors below (goauth.go:717-803) return
          non-nil fail-closed stubs when{" "}
          <code className="font-mono text-[13px] text-zinc-200">Auth</code> is
          nil or the underlying field is nil.{" "}
          <code className="font-mono text-[13px] text-zinc-200">Store()</code>{" "}
          and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            EmailDispatcher()
          </code>{" "}
          return nil when unset, and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            PurgeExpiredSessions
          </code>{" "}
          returns{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            (0, errSessionNotConfigured)
          </code>
          .
        </p>

        <KeyTable
          rows={[
            [
              "NewWithStore(store, cfg, opts...)",
              "Validates config via ValidateForExternalStore(), wires auth, session, oauth, totp, rate limiters, email.AsyncDispatcher, and Handler on a db.CoreStore. A nil store returns autherr.CodeInvalidConfig.",
            ],
            [
              "Close() error",
              "Idempotent shutdown: stops limiter cleanup goroutines, drains emailDispatcher, drains the hook dispatcher, and closes the store.",
            ],
            [
              "Store() db.CoreStore",
              "Returns the underlying storage abstraction (nil-safe on receiver).",
            ],
            [
              "RequireAuth(next http.Handler) http.Handler",
              "Middleware validating cookie or Bearer session credentials and injecting session context.",
            ],
            [
              "CSRF(next http.Handler) http.Handler",
              "Double Submit Cookie CSRF middleware bound to cfg (Bearer requests exempt).",
            ],
            [
              "Handler() http.Handler",
              "Returns the root HTTP handler, or a fail-closed unconfiguredHandler returning autherr.CodeInvalidConfig (errAuthNotConfigured).",
            ],
            [
              "AuthService() auth.Service",
              "Returns the core auth.Service, or a fail-closed unconfiguredAuthService returning autherr.CodeInvalidConfig (errAuthNotConfigured).",
            ],
            [
              "SessionService() session.Service",
              "Returns the configured session.Service, or a fail-closed unconfiguredSessionService returning autherr.CodeInvalidConfig (errSessionNotConfigured).",
            ],
            [
              "SessionHandler() *handler.SessionHandler",
              "Returns the HTTP handler for session management, or a fail-closed handler.NewSessionHandler(nil, nil) when unconfigured. Unconfigured Logout and InvalidateAllSessions return 500 CodeInvalidConfig (InvalidateAllSessions checks userID == uuid.Nil → ErrSessionNotFound first; ListSessions returns 500 CodeInternalError after its missing-user check). A configured handler clears session and CSRF cookies and returns 200 when no session is present.",
            ],
            [
              "UserService() user.Service",
              "Returns the self-service user.Service, or a fail-closed unconfiguredUserService returning autherr.CodeInvalidConfig (errUserNotConfigured).",
            ],
            [
              "AuditService() audit.Service",
              "Returns the security audit.Service, or a fail-closed unconfiguredAuditService returning autherr.CodeInvalidConfig (errAuditNotConfigured).",
            ],
            [
              "PasskeyService() passkey.Service",
              "Returns the WebAuthn / passkey.Service, or a fail-closed unconfiguredPasskeyService returning autherr.CodeInvalidConfig (errPasskeyNotConfigured) when disabled.",
            ],
            [
              "MagicLinkService() magiclink.Service",
              "Returns the passwordless magiclink.Service, or a fail-closed unconfiguredMagicLinkService returning autherr.CodeInvalidConfig (errMagicLinkNotConfigured) when disabled.",
            ],
            [
              "WithRateLimiters(l ratelimit.RateLimiters) Option",
              "Supplies custom limiters for the 24 ratelimit.RateLimiters fields.",
            ],
            [
              "OAuthService() oauth.Service",
              "Returns the configured oauth.Service, or a fail-closed unconfiguredOAuthService returning autherr.CodeInvalidConfig (errOAuthNotConfigured).",
            ],
            [
              "TOTPService() totp.Service",
              "Returns the configured totp.Service, or a fail-closed unconfiguredTOTPService returning autherr.CodeInvalidConfig (errTOTPNotConfigured).",
            ],
            [
              "PurgeExpiredSessions(ctx) (int64, error)",
              "Deletes sessions past absolute or idle expiry across all users; returns (0, errSessionNotConfigured) on a nil receiver or unconfigured sessionSvc.",
            ],
            [
              "EmailDispatcher() email.Dispatcher",
              "Returns the async email dispatcher if configured, or nil.",
            ],
          ]}
        />

        <p>
          <code className="font-mono text-[13px] text-zinc-200">
            SessionService()
          </code>{" "}
          and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            SessionHandler()
          </code>{" "}
          guard unconfigured sessions differently:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            HTTP{" "}
            <code className="font-mono text-[13px] text-zinc-200">Logout</code>{" "}
            is{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              SessionHandler.Logout
            </code>
            , whose nil-service guard returns{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              500 INVALID_CONFIG
            </code>{" "}
            (
            <code className="font-mono text-[13px] text-zinc-200">
              autherr.CodeInvalidConfig
            </code>
            ) directly (handler/session.go:153-157); the Go error message is{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              session service unconfigured
            </code>
            , wire-sanitized by{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              WriteJSON
            </code>{" "}
            to{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              internal server error
            </code>
            .{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              session.Service
            </code>{" "}
            has no{" "}
            <code className="font-mono text-[13px] text-zinc-200">Logout</code>{" "}
            method (session/session.go:22-37), so it never reaches{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              unconfiguredSessionService
            </code>
            .
          </li>
          <li>
            Only the service call{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              SessionService().ListSessions(...)
            </code>{" "}
            reaches{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              unconfiguredSessionService
            </code>{" "}
            and returns{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              errSessionNotConfigured
            </code>{" "}
            (goauth.go:894-899; every stub method returns that sentinel,
            goauth.go:874-900). HTTP{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              SessionHandler.ListSessions
            </code>{" "}
            has its own nil-service guard returning{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              500 INTERNAL_ERROR
            </code>{" "}
            after its missing-user check (handler/session.go:190-201) and never
            reaches the stub.
          </li>
          <li>
            HTTP{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              GetCurrentSession
            </code>{" "}
            returns{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              ErrSessionNotFound
            </code>{" "}
            (401) from its missing-context guard before any service call
            (handler/session.go:136-141);{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              WriteJSON
            </code>{" "}
            normalizes it to{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              SESSION_INVALID
            </code>{" "}
            on the wire.
          </li>
        </ul>

        <p>
          <code className="font-mono text-[13px] text-zinc-200">
            WithRateLimiters
          </code>{" "}
          configures the 24{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            ratelimit.RateLimiters
          </code>{" "}
          fields:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li><code className="font-mono text-[13px] text-zinc-200">Login</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">LoginIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Signup</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">SignupIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Reset</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">ResetIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Resend</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">ResendIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Profile</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">ProfileIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Delete</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">DeleteIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Session</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">SessionIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Logout</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">LogoutIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">OAuthIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">TOTP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">MagicLink</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">MagicLinkIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">PasskeyRegister</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">PasskeyRegisterIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Audit</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">AuditIP</code></li>
        </ul>
        <p>
          Non-nil fields overwrite; repeated calls compose field by field; nil
          and typed-nil fields leave the prior value (library default when
          unset). Custom limiters are caller-owned; see /docs/rate-limiting.
        </p>

        <p>
          At Auth boot on a non-nil store, two bundle classes are checked
          (unconditional first, feature-conditional second); a missing required
          bundle fails boot with{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.CodeDatabaseError
          </code>{" "}
          and message{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            {"store does not implement db.<Bundle>"}
          </code>
          .
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              db.AuditStore
            </code>{" "}
            — checked unconditionally at Auth boot (goauth.go:334-336).
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              db.AccountStore
            </code>{" "}
            — checked unconditionally at Auth boot (goauth.go:343-345).
          </li>
        </ul>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              db.PasskeyStore
            </code>{" "}
            when WebAuthn is enabled (goauth.go:354-356).
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              db.Store
            </code>{" "}
            for OAuth when OAuth providers are configured (goauth.go:454-457).
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              db.TwoFactorStore
            </code>{" "}
            when TOTP is configured (goauth.go:473-476).
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              db.MagicLinkBackingStore
            </code>{" "}
            when magic links are enabled (goauth.go:535-538).
          </li>
        </ul>
      </Section>

      <Section title="config — Configuration & redaction">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/config
          </code>
          . Start from{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            DefaultConfig()
          </code>{" "}
          and call{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            Validate()
          </code>{" "}
          before passing config to any constructor.
        </p>

        <KeyTable
          rows={[
            [
              "Config",
              "Top-level runtime configuration covering nested groups and service settings.",
            ],
            [
              "Argon2Config",
              "Memory (min 19456 KiB, max 262144 KiB, default 65536), Time (min 2, max 10, default 3), Parallelism (min 1, max 16, default 4), SaltLength (min 16, max 64), KeyLength (min 32, max 128).",
            ],
            [
              "ProviderConfig",
              "Per-provider OAuth credentials and nested provider structs.",
            ],
            [
              "OAuthConfig",
              "OAuth provider registry and flow settings.",
            ],
            [
              "RequestTimeout (30s)",
              "Per-request execution deadline in the default handler chain. Zero resolves to the 30s default, the accepted range is 1s-60s, and the guard cannot be disabled by configuration. Expiry produces a 503 timeout response.",
            ],
            [
              "Session.CookiePath (\"/\")",
              "Cookie Path for the session; must cover the mounted /auth family.",
            ],
            [
              "WebAuthnConfig",
              "Enabled, RPID, RPDisplayName, RPOrigins, ChallengeTTL (5m default, 1m-30m), UserVerification (\"preferred\" or \"required\").",
            ],
            [
              "MagicLinkConfig",
              "Enabled, TokenTTL (15m default, 5m-60m), RateLimitWindow (15m), RateLimitMax (5), RateLimitIPMax (20).",
            ],
            [
              "TOTPConfig",
              "EncryptionKey (64-hex AES-256), Keyring (kid:base64key[,...]), Issuer (default \"go-auth\"), ChallengeTokenTTL (1m–30m, default 10m), AttemptWindow (min 1m), MaxAttemptsPerWindow (min 1).",
            ],
            [
              "SecurityHeadersConfig",
              "Security response headers policy, including HSTS controls.",
            ],
            [
              "DatabaseType*",
              "Supported dialect constants: DatabaseTypePostgres (\"postgres\"), DatabaseTypeMySQL (\"mysql\"), DatabaseTypeMongoDB (\"mongodb\").",
            ],
            [
              "DefaultConfig() Config",
              "Returns a validated Config with production-safe defaults.",
            ],
            [
              "DefaultTOTPConfig() TOTPConfig",
              "Returns safe production defaults for TOTPConfig (Issuer \"go-auth\", ChallengeTokenTTL 10m, MaxAttemptsPerWindow 5, AttemptWindow 5m).",
            ],
            [
              "(c *Config) Validate() error",
              "Validates all sub-configs, merges typed OAuth provider structs into OAuth.Providers, and returns *autherr.Error on invalid settings.",
            ],
            [
              "(c *Config) ValidateForExternalStore() error",
              "Validates and normalizes all sub-configs while skipping DatabaseURL validation (used by goauth.NewWithStore and auth.NewWithStore).",
            ],
            [
              "RedactURL(rawURL string) string",
              "Masks credentials in PostgreSQL URLs, MongoDB URIs, and MySQL DSNs for safe logging.",
            ],
            [
              "RedactMySQLDSN(rawDSN string) (string, bool)",
              "Parses a MySQL DSN and masks Passwd and secret query parameters; returns (redacted, true) on match.",
            ],
          ]}
        />

        <ul className="list-disc space-y-2 pl-5">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">Config</code>{" "}
            nested groups:{" "}
            <code className="font-mono text-[13px] text-zinc-200">Password</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Session</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">CSRF</code>, and{" "}
            <code className="font-mono text-[13px] text-zinc-200">RateLimit</code>.
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">Config</code>{" "}
            top-level fields:{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              DatabaseType
            </code>
            ,{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              DatabaseURL
            </code>
            ,{" "}
            <code className="font-mono text-[13px] text-zinc-200">BaseURL</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Argon2</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">OAuth</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">TOTP</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              SecurityHeaders
            </code>
            ,{" "}
            <code className="font-mono text-[13px] text-zinc-200">CORS</code>, and
            email settings.
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              ProviderConfig
            </code>{" "}
            credentials:{" "}
            <code className="font-mono text-[13px] text-zinc-200">ClientID</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              ClientSecret
            </code>{" "}
            with{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              {"json:\"-\""}
            </code>
            ,{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              RedirectURL
            </code>
            ,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Scopes</code>,
            and{" "}
            <code className="font-mono text-[13px] text-zinc-200">Enabled</code>.
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">Apple</code> →{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              AppleConfig
            </code>
            :{" "}
            <code className="font-mono text-[13px] text-zinc-200">TeamID</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">KeyID</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">PrivateKey</code>{" "}
            with{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              {"json:\"-\""}
            </code>
            .
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">Entra</code> →{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              EntraConfig
            </code>
            :{" "}
            <code className="font-mono text-[13px] text-zinc-200">Tenant</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              TrustedTenants
            </code>
            ,{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              JWKSCacheTTL
            </code>
            .
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">Facebook</code>{" "}
            →{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              FacebookProviderConfig
            </code>
            :{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              GraphVersion
            </code>{" "}
            and{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              AssertEmailVerified
            </code>
            .
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              OAuthConfig
            </code>
            :{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              Providers
            </code>{" "}
            map, typed provider sections (
            <code className="font-mono text-[13px] text-zinc-200">
              Microsoft
            </code>
            ,{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              Facebook
            </code>
            ,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Discord</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">X</code>),{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              StateCookieName
            </code>
            ,{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              StateCookiePath
            </code>
            ,{" "}
            <code className="font-mono text-[13px] text-zinc-200">StateTTL</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              StateSecret
            </code>{" "}
            (min 32 bytes),{" "}
            <code className="font-mono text-[13px] text-zinc-200">TokenKEK</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              CallbackBaseURL
            </code>
            , and{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              StateCookieSameSite
            </code>
            .{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              StateCookiePath
            </code>{" "}
            follows the same cover-/auth rule as{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              Session.CookiePath
            </code>{" "}
            and fails with{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              autherr.ErrOAuthStateCookiePathInvalid
            </code>
            .
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              SecurityHeadersConfig
            </code>
            :{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              FrameOptions
            </code>{" "}
            (
            <code className="font-mono text-[13px] text-zinc-200">
              &quot;DENY&quot;
            </code>
            /
            <code className="font-mono text-[13px] text-zinc-200">
              &quot;SAMEORIGIN&quot;
            </code>
            ),{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              ReferrerPolicy
            </code>
            ,{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              ContentSecurityPolicy
            </code>
            ,{" "}
            <code className="font-mono text-[13px] text-zinc-200">HSTSMaxAge</code>
            ,{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              DisableHSTS
            </code>{" "}
            (
            <code className="font-mono text-[13px] text-zinc-200">false</code>{" "}
            emits HSTS),{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              DisableHSTSIncludeSubdomains
            </code>{" "}
            (
            <code className="font-mono text-[13px] text-zinc-200">false</code>{" "}
            emits includeSubDomains), and{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              HSTSPreload
            </code>
            .
          </li>
        </ul>
        <p>
          <code className="font-mono text-[13px] text-zinc-200">
            Session.CookiePath
          </code>{" "}
          must cover the mounted{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth</code>{" "}
          family:{" "}
          <code className="font-mono text-[13px] text-zinc-200">/</code> and{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth</code> are
          accepted; narrower values such as{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth/oauth</code>{" "}
          are rejected with{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.ErrSessionCookiePathInvalid
          </code>
          .
        </p>

        <Callout variant="security" title="slog.LogValuer & Stringer redaction">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <code className="font-mono text-[12px]">ProviderConfig</code>,{" "}
              <code className="font-mono text-[12px]">AppleConfig</code>,{" "}
              <code className="font-mono text-[12px]">EntraConfig</code>,{" "}
              <code className="font-mono text-[12px]">
                FacebookProviderConfig
              </code>
              ,{" "}
              <code className="font-mono text-[12px]">OAuthConfig</code>, and{" "}
              <code className="font-mono text-[12px]">TOTPConfig</code> implement{" "}
              <code className="font-mono text-[12px]">slog.LogValuer</code> (
              <code className="font-mono text-[12px]">LogValue()</code>),{" "}
              <code className="font-mono text-[12px]">fmt.Stringer</code>, and{" "}
              <code className="font-mono text-[12px]">fmt.GoStringer</code>.
            </li>
          </ul>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              The secrets{" "}
              <code className="font-mono text-[12px]">ClientSecret</code>,{" "}
              <code className="font-mono text-[12px]">PrivateKey</code>,{" "}
              <code className="font-mono text-[12px]">StateSecret</code>,{" "}
              <code className="font-mono text-[12px]">TokenKEK</code>,{" "}
              <code className="font-mono text-[12px]">EncryptionKey</code>, and{" "}
              <code className="font-mono text-[12px]">Keyring</code> render as{" "}
              <code className="font-mono text-[12px]">[REDACTED]</code> when
              non-empty.
            </li>
          </ul>
          <p>
            <code className="font-mono text-[12px]">
              ProviderConfig.ClientSecret
            </code>{" "}
            and{" "}
            <code className="font-mono text-[12px]">
              AppleConfig.PrivateKey
            </code>{" "}
            carry{" "}
            <code className="font-mono text-[12px]">{"`json:\"-\"`"}</code> tags
            so they are excluded from JSON serialization.
          </p>
        </Callout>
      </Section>

      <Section title="handler — Router, options & middleware">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/handler
          </code>
          . Use{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            handler.New
          </code>{" "}
          when composing the HTTP router directly with custom{" "}
          <code className="font-mono text-[13px] text-zinc-200">Option</code>{" "}
          functions.
        </p>

        <Code
          filename="handler.go"
          code={`// Pure assembler: does not construct services or own background goroutines (no Close()).
func New(cfg config.Config, authSvc auth.Service, opts ...Option) *Handler

// Narrow handler interfaces & constructors
type Pinger interface { Ping(ctx context.Context) error }
type OAuthService interface {
    InitiateFlow(w http.ResponseWriter, r *http.Request, providerID string) (string, error)
    HandleCallback(ctx context.Context, w http.ResponseWriter, r *http.Request, providerID, code, state string, sessionType db.SessionType) (*session.Session, string, string, error)
}
type OAuthRegistry interface { Get(providerID string) (oauth.Provider, error) }
type AuthSessionService interface {
    CreateSession(ctx context.Context, userID uuid.UUID, credentialVersion int, sessionType db.SessionType, ip, userAgent string) (*session.Session, string, error)
    InvalidateSession(ctx context.Context, rawID string) error
}
type SessionGetter interface { GetSession(ctx context.Context, rawID string) (*session.Session, error) }
func NewSessionHandler(svc session.Service, cfg *config.Config) *SessionHandler
func NewUserHandler(svc user.Service, resolver *ratelimit.IPResolver, opts ...UserOption) *UserHandler
func NewAuditHandler(svc audit.Service, opts ...AuditOption) *AuditHandler

// Middleware
func RequireAuth(sessionSvc SessionGetter, cfg *config.Config) func(http.Handler) http.Handler
func CORS(cfg config.Config) func(http.Handler) http.Handler
func SecurityHeaders(cfg *config.Config) func(http.Handler) http.Handler
func RequestTimeout(d time.Duration) func(http.Handler) http.Handler
func Recovery(logger *slog.Logger) func(http.Handler) http.Handler`}
        />

        <KeyTable
          rows={[
            ["WithStore(pinger Pinger)", "Accepts handler.Pinger and sets it when no Pinger is already attached (pure assembler; does not construct services)."],
            [
              "WithPinger(pinger Pinger)",
              "Attaches a Pinger for /health database checks.",
            ],
            [
              "WithSessionService(svc)",
              "Attaches a custom session.Service.",
            ],
            [
              "WithSessionHandler(sh)",
              "Attaches a pre-configured *SessionHandler.",
            ],
            [
              "WithOAuthRegistry(svc OAuthService, registry OAuthRegistry)",
              "Attaches an OAuthService and OAuthRegistry.",
            ],
            [
              "WithRateLimiters(l ratelimit.RateLimiters)",
              "Configures custom limiters for the 24 ratelimit.RateLimiters fields.",
            ],
            [
              "WithTOTPService(svc)",
              "Attaches a totp.Service to Handler.",
            ],
            [
              "RequestTimeout(d)",
              "Wraps the chain with http.TimeoutHandler; expiry writes 503 with the fixed body {\"code\":\"INTERNAL_ERROR\",\"message\":\"request timed out\"}.",
            ],
            [
              "NewUserHandler(svc, resolver, opts...)",
              "0.6.0 removed the config.Config parameter; resolver may be nil (socket peer). It passes the resolved client IP and user agent into user.Service.UpdateProfile / DeleteAccount, whose signatures gained those parameters in 0.6.0; profile responses carry Cache-Control: no-store.",
            ],
            [
              "NewAuditHandler(svc, opts...)",
              "0.6.0 removed the config.Config parameter.",
            ],
            [
              "WithUserService(us)",
              "Attaches a user.Service for the self-service profile and account lifecycle endpoints.",
            ],
            [
              "WithAuditService(as)",
              "Attaches an audit.Service for the security audit log endpoint.",
            ],
            [
              "WithPasskeyService(ps)",
              "Attaches a passkey.Service interface implementation for the WebAuthn / passkey routes.",
            ],
            [
              "WithMagicLinkService(svc)",
              "Attaches a magiclink.Service for the passwordless magic link routes.",
            ],
            [
              "WithIPResolver(r)",
              "Injects a proxy-aware *ratelimit.IPResolver for client IP extraction.",
            ],
            [
              "WithHookDispatcher(d)",
              "Injects a *hooks.Dispatcher for lifecycle hook callbacks.",
            ],
          ]}
        />

        <p>
          <code className="font-mono text-[13px] text-zinc-200">
            WithRateLimiters
          </code>{" "}
          configures the 24{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            ratelimit.RateLimiters
          </code>{" "}
          fields:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li><code className="font-mono text-[13px] text-zinc-200">Login</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">LoginIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Signup</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">SignupIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Reset</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">ResetIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Resend</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">ResendIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Profile</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">ProfileIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Delete</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">DeleteIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Session</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">SessionIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Logout</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">LogoutIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">OAuthIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">TOTP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">MagicLink</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">MagicLinkIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">PasskeyRegister</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">PasskeyRegisterIP</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">Audit</code></li>
          <li><code className="font-mono text-[13px] text-zinc-200">AuditIP</code></li>
        </ul>
        <p>
          Every field is assigned, so a second call wholly replaces the first;
          nil fields leave the matching endpoint unthrottled (nil
          Session/SessionIP keep a pre-attached SessionHandler's limiters).
        </p>

        <p>
          <code className="font-mono text-[13px] text-zinc-200">handler.New</code>{" "}
          wraps the mux with{" "}
          <code className="font-mono text-[13px] text-zinc-200">SecurityHeaders</code>,{" "}
          <code className="font-mono text-[13px] text-zinc-200">CORS</code>,{" "}
          <code className="font-mono text-[13px] text-zinc-200">RequestTimeout</code>, and{" "}
          <code className="font-mono text-[13px] text-zinc-200">Recovery</code> in
          that order.
        </p>

        <p>
          <code className="font-mono text-[13px] text-zinc-200">
            NewUserHandler
          </code>{" "}
          and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            NewAuditHandler
          </code>{" "}
          accept these options:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              NewUserHandler
            </code>
            :{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              WithUserConfig
            </code>{" "}
            and{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              WithUserRateLimiters
            </code>{" "}
            (handler/user.go:33,42).
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              NewAuditHandler
            </code>
            :{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              WithAuditHandlerIPResolver
            </code>{" "}
            and{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              WithAuditHandlerRateLimiters
            </code>{" "}
            (handler/audit.go:28,37).
          </li>
        </ul>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Context helpers
        </h3>
        <KeyTable
          rows={[
            [
              "UserIDFromContext(ctx) (uuid.UUID, bool)",
              "Extracts authenticated user UUID; returns false if missing or uuid.Nil.",
            ],
            [
              "SessionFromContext(ctx) *session.Session",
              "Returns the authenticated *session.Session, or nil.",
            ],
            [
              "SessionIDFromContext(ctx) (uuid.UUID, bool)",
              "Extracts authenticated session UUID; returns false if missing or uuid.Nil.",
            ],
          ]}
        />

        <Callout variant="note" title="Middleware & context guarantees">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <code className="font-mono text-[12px]">RequireAuth</code>{" "}
              enforces transport binding (cookie sessions only via cookie; bearer
              sessions only via{" "}
              <code className="font-mono text-[12px]">
                Authorization: Bearer
              </code>
              ).
            </li>
            <li>
              <code className="font-mono text-[12px]">RequireAuth</code> never
              exposes raw session tokens via request-context accessors (in
              v0.7.0,{" "}
              <code className="font-mono text-[12px]">
                RawSessionIDFromContext
              </code>{" "}
              was removed; use{" "}
              <code className="font-mono text-[12px]">
                SessionIDFromContext
              </code>{" "}
              for the session UUID).
            </li>
            <li>
              <code className="font-mono text-[12px]">SecurityHeaders</code>{" "}
              locks baseline headers at write time.
            </li>
            <li>
              <code className="font-mono text-[12px]">Recovery</code> catches
              panics and writes{" "}
              <code className="font-mono text-[12px]">INTERNAL_ERROR</code>{" "}
              unless the response is already committed.
            </li>
          </ul>
        </Callout>
      </Section>

      <Section title="autherr — Typed errors & HTTP mapping">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/autherr
          </code>
          . Domain errors wrap an optional internal cause while serializing only{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            {"{\"code\", \"message\"}"}
          </code>{" "}
          to HTTP clients. Use stdlib{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            errors.Is
          </code>
          ,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            errors.As
          </code>
          , and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            errors.Unwrap
          </code>{" "}
          for sentinel and cause inspection.
        </p>

        <Code
          filename="autherr/errors.go"
          code={`type Code string

type Response struct {
    Code    Code   \`json:"code"\`
    Message string \`json:"message"\`
}

type Error struct { /* unexported fields: code, message, cause */ }
func (e *Error) Code() Code
func (e *Error) Message() string
func (e *Error) Error() string
func (e *Error) Unwrap() error
func (e *Error) Is(target error) bool
func (e *Error) HTTPStatus() int
func (c Code) HTTPStatus() int

func New(code Code, message string, cause error) *Error
func Wrap(cause error, defaultCode Code, message string) error
func WrapOverride(cause error, code Code, message string) error
func WriteJSON(w http.ResponseWriter, err error)

// (*Error)(nil).HTTPStatus() returns 500 (http.StatusInternalServerError).
// WriteJSON(w, nil) writes 500 with {"code":"INTERNAL_ERROR","message":"internal server error"}.`}
        />

        <EndpointTable
          rows={[
            [
              "400",
              "Bad Request",
              "PASSWORD_TOO_SHORT, PASSWORD_TOO_LONG, PASSWORD_TOO_COMMON, INVALID_EMAIL, VALIDATION_ERROR, INVALID_TOKEN, TOKEN_EXPIRED, OAUTH_CALLBACK_FAILED, OAUTH_CODE_INVALID, OAUTH_EMAIL_UNVERIFIED, OAUTH_EMAIL_REQUIRED, OAUTH_TENANT_INVALID, TOTP_NOT_ENROLLED, TOTP_CODE_INVALID, TOTP_CODE_REPLAYED, TOTP_BACKUP_CODE_INVALID, DATABASE_UNSUPPORTED, WEBAUTHN_NOT_ENABLED, WEBAUTHN_CHALLENGE_INVALID, WEBAUTHN_CHALLENGE_EXPIRED, MAGIC_LINK_NOT_ENABLED, MAGIC_LINK_TOKEN_INVALID, MAGIC_LINK_TOKEN_EXPIRED",
            ],
            [
              "401",
              "Unauthorized",
              "INVALID_CREDENTIALS, UNAUTHENTICATED, SESSION_NOT_FOUND, SESSION_EXPIRED, SESSION_INVALID, MFA_REQUIRED, MFA_INVALID_CODE, TWO_FACTOR_TOKEN_INVALID, TWO_FACTOR_TOKEN_EXPIRED, OAUTH_ID_TOKEN_INVALID, OAUTH_REAUTH_REQUIRED, WEBAUTHN_VERIFICATION_FAILED, WEBAUTHN_SIGN_COUNT_INVALID",
            ],
            [
              "403",
              "Forbidden",
              "EMAIL_NOT_VERIFIED, CSRF_TOKEN_MISSING, CSRF_TOKEN_INVALID, OAUTH_STATE_INVALID",
            ],
            [
              "404",
              "Not Found",
              "NOT_FOUND, USER_NOT_FOUND, TOKEN_NOT_FOUND, OAUTH_ACCOUNT_NOT_LINKED, OAUTH_PROVIDER_NOT_FOUND, WEBAUTHN_CREDENTIAL_NOT_FOUND",
            ],
            [
              "405",
              "Method Not Allowed",
              "METHOD_NOT_ALLOWED",
            ],
            [
              "409",
              "Conflict",
              "USER_ALREADY_EXISTS, EMAIL_ALREADY_EXISTS, OAUTH_ACCOUNT_ALREADY_LINKED, OAUTH_ACCOUNT_LINK_CONFLICT, TOTP_ALREADY_ENABLED, WEBAUTHN_CREDENTIAL_EXISTS",
            ],
            [
              "429",
              "Too Many Requests",
              "RATE_LIMIT_EXCEEDED, TWO_FACTOR_MAX_ATTEMPTS_EXCEEDED, TOTP_RATE_LIMIT_EXCEEDED, OAUTH_RATE_LIMIT_EXCEEDED",
            ],
            [
              "500",
              "Internal Server Error",
              "DATABASE_ADAPTER_FAILED, OAUTH_TOKEN_DECRYPTION_FAILED, and default fallback (all 500s sanitized on the wire)",
            ],
            [
              "501",
              "Not Implemented",
              "TRANSACTION_UNSUPPORTED, OAUTH_REFRESH_UNSUPPORTED",
            ],
            [
              "502",
              "Bad Gateway",
              "OAUTH_PROVIDER_ERROR, OAUTH_TOKEN_EXCHANGE_FAILED",
            ],
            [
              "503",
              "Service Unavailable",
              "DATABASE_UNAVAILABLE, INTERNAL_ERROR (request timeout body only)",
            ],
          ]}
        />

        <p>
          The user and audit handlers now serialize errors through{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.WriteJSON
          </code>
          , so their responses use the canonical envelope instead of ad-hoc{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            {"{\"error\"}"}
          </code>{" "}
          bodies, and known auth errors keep their canonical status.
        </p>

        <Callout variant="warning" title="Wire sanitization rules in WriteJSON">
          <p>
            Wire sanitization rules applied by{" "}
            <code className="font-mono text-[12px]">WriteJSON</code>:
          </p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <code className="font-mono text-[12px]">SESSION_NOT_FOUND</code>{" "}
              and{" "}
              <code className="font-mono text-[12px]">SESSION_EXPIRED</code>{" "}
              normalize to{" "}
              <code className="font-mono text-[12px]">SESSION_INVALID</code>{" "}
              (401) on the wire.
            </li>
            <li>
              Any error mapping to HTTP{" "}
              <code className="font-mono text-[12px]">500</code> — including{" "}
              <code className="font-mono text-[12px]">
                DATABASE_ADAPTER_FAILED
              </code>
              ,{" "}
              <code className="font-mono text-[12px]">
                OAUTH_TOKEN_DECRYPTION_FAILED
              </code>
              , or non-<code className="font-mono text-[12px]">*Error</code>{" "}
              values — is rewritten to{" "}
              <code className="font-mono text-[12px]">
                {"{\"code\":\"INTERNAL_ERROR\",\"message\":\"internal server error\"}"}
              </code>
              .
            </li>
            <li>
              <code className="font-mono text-[12px]">RequestTimeout</code> is
              the one response whose status (503) is fixed by the middleware
              body while its{" "}
              <code className="font-mono text-[12px]">code</code> field is{" "}
              <code className="font-mono text-[12px]">INTERNAL_ERROR</code>.
            </li>
          </ul>
        </Callout>

        <Callout
          variant="warning"
          title="Fail-closed nil receivers & removed v0.7.0 aliases"
        >
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <code className="font-mono text-[12px]">
                (*Error)(nil).HTTPStatus()
              </code>{" "}
              returns <code className="font-mono text-[12px]">500</code> (
              <code className="font-mono text-[12px]">
                http.StatusInternalServerError
              </code>
              , previously <code className="font-mono text-[12px]">200</code>).
            </li>
            <li>
              Calling{" "}
              <code className="font-mono text-[12px]">WriteJSON(w, nil)</code>{" "}
              substitutes{" "}
              <code className="font-mono text-[12px]">
                New(CodeInternalError, &quot;internal server error&quot;, nil)
              </code>{" "}
              and writes{" "}
              <code className="font-mono text-[12px]">500</code> with the
              sanitized envelope (previously{" "}
              <code className="font-mono text-[12px]">200</code> with an empty
              body).
            </li>
            <li>
              <code className="font-mono text-[12px]">
                autherr.WriteHTTP
              </code>{" "}
              was removed; serialize with{" "}
              <code className="font-mono text-[12px]">WriteJSON</code>.
            </li>
          </ul>
          <p>The duplicate alias sentinels were removed in v0.7.0:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <code className="font-mono text-[12px]">
                ErrInvalidCookieName
              </code>{" "}
              →{" "}
              <code className="font-mono text-[12px]">
                ErrSessionCookieNameInvalid
              </code>
            </li>
            <li>
              <code className="font-mono text-[12px]">
                ErrInvalidCookiePath
              </code>{" "}
              →{" "}
              <code className="font-mono text-[12px]">
                ErrSessionCookiePathInvalid
              </code>
            </li>
            <li>
              <code className="font-mono text-[12px]">
                ErrInvalidCookieDomain
              </code>{" "}
              →{" "}
              <code className="font-mono text-[12px]">
                ErrSessionCookieDomainInvalid
              </code>
            </li>
            <li>
              <code className="font-mono text-[12px]">ErrInvalidSession</code>{" "}
              →{" "}
              <code className="font-mono text-[12px]">ErrSessionInvalid</code>
            </li>
          </ul>
        </Callout>

        <JsonDrawer
          title="Sanitized 500 wire payload"
          status={500}
          statusLabel="INTERNAL_ERROR"
          data={{ code: "INTERNAL_ERROR", message: "internal server error" }}
        />
      </Section>

      <Section title="hooks — Lifecycle dispatcher">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/hooks
          </code>
          . The package spans{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            hooks/hooks.go
          </code>{" "}
          (types and callback set) and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            hooks/dispatcher.go
          </code>{" "}
          (execution). <code>Hooks</code> has <strong>21</strong> callback
          fields; <code>Dispatcher</code> exposes <strong>17</strong>{" "}
          <code>On*</code> methods. Every exported declaration appears once
          below with its source location.
        </p>
        <Code
          lang="go"
          code={`// hooks/hooks.go:9
type Mode int

// hooks/hooks.go:13
ModeNonBlocking Mode = iota // zero value and default

// hooks/hooks.go:15
ModeBlocking

// hooks/hooks.go:19-26
type Event struct {
	UserID    string
	SessionID string
	Provider  string
	IP        string
	UserAgent string
	Timestamp time.Time
}

// hooks/hooks.go:29
type Func func(ctx context.Context, event Event) error

// hooks/hooks.go:32-54
type Hooks struct`}
        />
        <p>
          The 21 <code>Hooks</code> fields are all <code>Func</code>. Each row
          gives its declaration site and the event source.
        </p>
        <KeyTable
          rows={[
            ["OnSignup Func", "hooks/hooks.go:33 · successful signup (auth/service.go:187)."],
            ["OnLogin Func", "hooks/hooks.go:34 · successful login (auth/service.go:221)."],
            ["OnLoginFailed Func", "hooks/hooks.go:35 · HTTP login-failure path (handler/auth.go:329)."],
            ["OnLogout Func", "hooks/hooks.go:36 · logout (auth/service.go:234)."],
            ["OnPasswordResetRequested Func", "hooks/hooks.go:37 · reset requested (auth/service.go:403)."],
            ["OnPasswordReset Func", "hooks/hooks.go:38 · reset completed (auth/service.go:608)."],
            ["OnEmailVerified Func", "hooks/hooks.go:39 · email verified (auth/service.go:332)."],
            ["OnOAuthLogin Func", "hooks/hooks.go:40 · OAuth login (oauth/service.go:971)."],
            ["OnOAuthLinked Func", "hooks/hooks.go:41 · OAuth account linked (oauth/service.go:967)."],
            ["OnTOTPEnabled Func", "hooks/hooks.go:42 · TOTP enabled (totp/service.go:284)."],
            ["OnTOTPDisabled Func", "hooks/hooks.go:43 · TOTP disabled (totp/service.go:699)."],
            ["OnTOTPVerified Func", "hooks/hooks.go:44 · TOTP verified (totp/service.go:465,594)."],
            ["OnSessionCreated Func", "hooks/hooks.go:45 · session created (session/session.go:161)."],
            ["OnSessionInvalidated Func", "hooks/hooks.go:46 · session invalidated (session/session.go:294,312); user.Service also dispatches through Dispatch (user/service.go:137-147,204-214)."],
            ["OnPasskeyRegistered Func", "hooks/hooks.go:47 · no Dispatcher method; passkey.Service invokes it through Dispatch (passkey/service.go:188)."],
            ["OnPasskeyDeleted Func", "hooks/hooks.go:48 · no Dispatcher method; passkey.Service invokes it through Dispatch (passkey/service.go:279)."],
            ["OnPasskeyLogin Func", "hooks/hooks.go:49 · no Dispatcher method; passkey.Service invokes it through Dispatch (passkey/service.go:290)."],
            ["OnPasskeyCloneDetected Func", "hooks/hooks.go:50 · no Dispatcher method; passkey.Service invokes it through Dispatch (passkey/service.go:321)."],
            ["OnMagicLinkRequested Func", "hooks/hooks.go:51 · magic link requested (magiclink/service.go:154-160)."],
            ["OnMagicLinkVerified Func", "hooks/hooks.go:52 · magic link verified (magiclink/service.go:227-233,248-255)."],
            ["OnMagicLinkFailed Func", "hooks/hooks.go:53 · magic link failed (magiclink/service.go:352-358)."],
          ]}
        />
        <Code
          lang="go"
          code={`// hooks/dispatcher.go:18
type Dispatcher struct

// hooks/dispatcher.go:31-46
func NewDispatcher(h Hooks, mode Mode, timeout time.Duration, logger *slog.Logger) *Dispatcher

// hooks/dispatcher.go:50-99
func (d *Dispatcher) Dispatch(ctx context.Context, name string, fn Func, event Event) error

// hooks/dispatcher.go:116-136
func (d *Dispatcher) Shutdown(ctx context.Context) error`}
        />
        <p>
          The 17 <code>On*</code> methods forward to the matching{" "}
          <code>Hooks</code> field. Each has the signature{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            func (d *Dispatcher) On&lt;Name&gt;(ctx context.Context, e Event)
            error
          </code>
          .
        </p>
        <Code
          lang="go"
          code={`func (d *Dispatcher) OnSignup(ctx context.Context, e Event) error // hooks/dispatcher.go:139
func (d *Dispatcher) OnLogin(ctx context.Context, e Event) error // hooks/dispatcher.go:147
func (d *Dispatcher) OnLoginFailed(ctx context.Context, e Event) error // hooks/dispatcher.go:155
func (d *Dispatcher) OnLogout(ctx context.Context, e Event) error // hooks/dispatcher.go:163
func (d *Dispatcher) OnPasswordResetRequested(ctx context.Context, e Event) error // hooks/dispatcher.go:171
func (d *Dispatcher) OnPasswordReset(ctx context.Context, e Event) error // hooks/dispatcher.go:179
func (d *Dispatcher) OnEmailVerified(ctx context.Context, e Event) error // hooks/dispatcher.go:187
func (d *Dispatcher) OnOAuthLogin(ctx context.Context, e Event) error // hooks/dispatcher.go:195
func (d *Dispatcher) OnOAuthLinked(ctx context.Context, e Event) error // hooks/dispatcher.go:203
func (d *Dispatcher) OnTOTPEnabled(ctx context.Context, e Event) error // hooks/dispatcher.go:211
func (d *Dispatcher) OnTOTPDisabled(ctx context.Context, e Event) error // hooks/dispatcher.go:219
func (d *Dispatcher) OnTOTPVerified(ctx context.Context, e Event) error // hooks/dispatcher.go:227
func (d *Dispatcher) OnSessionCreated(ctx context.Context, e Event) error // hooks/dispatcher.go:235
func (d *Dispatcher) OnSessionInvalidated(ctx context.Context, e Event) error // hooks/dispatcher.go:243
func (d *Dispatcher) OnMagicLinkRequested(ctx context.Context, e Event) error // hooks/dispatcher.go:251
func (d *Dispatcher) OnMagicLinkVerified(ctx context.Context, e Event) error // hooks/dispatcher.go:259
func (d *Dispatcher) OnMagicLinkFailed(ctx context.Context, e Event) error // hooks/dispatcher.go:267`}
        />
        <p>
          <strong className="text-zinc-200">Sentinel errors:</strong> the
          package exports none at v0.7.0. There is also no hooks config
          struct: mode and timeout are constructor arguments to{" "}
          <code>NewDispatcher</code> (hooks/dispatcher.go:31-46).
        </p>
        <p>
          Guide: <Link href="/docs/hooks">Hooks</Link> · Error catalogue:{" "}
          <Link href="/docs/error-reference#hooks">Error Reference → Hooks</Link>
        </p>
      </Section>
    </div>
  );
}
