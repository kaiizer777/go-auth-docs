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
        lede="Root facade, runtime configuration, HTTP handler wiring, middleware, context helpers, and typed error serialization across goauth, config, handler, and autherr."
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
    Handler        http.Handler
    Auth           auth.Service
    Session        session.Service
    SessionHandler *handler.SessionHandler
    User           user.Service
    Audit          audit.Service
    Passkey        *passkey.Service
    MagicLink      magiclink.Service
    // oauth and totp are unexported; access via OAuthService() / TOTPService()
}

type Option func(*options)
func WithOAuthProvider(p oauth.Provider) Option
func WithOAuthRegistry(r oauth.Registry) Option
func WithHooks(h hooks.Hooks) Option
func WithHookMode(m hooks.Mode) Option
func NewWithStore(store db.Store, cfg config.Config, opts ...Option) (*Auth, error)`}
        />

        <KeyTable
          rows={[
            [
              "NewWithStore(store, cfg, opts...)",
              "Validates config via ValidateForExternalStore(), wires auth, session, oauth, totp, rate limiters, email.AsyncDispatcher, and Handler on a db.Store (rejects nil store with autherr.CodeDatabaseError).",
            ],
            [
              "Close() error",
              "Idempotent shutdown: stops limiter cleanup goroutines, drains emailDispatcher, drains the hook dispatcher, and closes the store.",
            ],
            [
              "Store() db.Store",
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
              "SessionService() session.Service",
              "Returns the configured session.Service.",
            ],
            [
              "User user.Service",
              "Self-service profile and account lifecycle service.",
            ],
            [
              "Audit audit.Service",
              "Security audit log service.",
            ],
            [
              "Passkey *passkey.Service",
              "WebAuthn / passkey service; nil when WebAuthn is disabled.",
            ],
            [
              "MagicLink magiclink.Service",
              "Passwordless magic link service; nil when disabled.",
            ],
            [
              "Root limiter options",
              "WithResendRateLimiters, WithProfileRateLimiters, WithDeleteRateLimiters, WithSessionRateLimiters, WithLogoutRateLimiters, WithPasskeyRegisterRateLimiters, WithAuditRateLimiters, plus their ...IP... variants, supply custom per-endpoint limiters; see /docs/rate-limiting for the full matrix.",
            ],
            [
              "OAuthService() oauth.Service",
              "Returns the configured oauth.Service, or a fail-closed unconfigured implementation returning autherr.CodeInvalidConfig.",
            ],
            [
              "TOTPService() totp.Service",
              "Returns the configured totp.Service, or a fail-closed unconfigured implementation returning autherr.CodeInvalidConfig.",
            ],
            [
              "PurgeExpiredSessions(ctx) (int64, error)",
              "Deletes sessions past absolute or idle expiry across all users.",
            ],
            [
              "EmailDispatcher() email.Dispatcher",
              "Returns the async email dispatcher if configured, or nil.",
            ],
          ]}
        />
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
              "Top-level runtime configuration: DatabaseType, DatabaseURL, BaseURL, Argon2, OAuth, TOTP, SecurityHeaders, session, cookie, CORS, rate-limit, and email settings.",
            ],
            [
              "Argon2Config",
              "Memory (min 19456 KiB, max 262144 KiB, default 65536), Time (min 2, max 10, default 3), Parallelism (min 1, max 16, default 4), SaltLength (min 16, max 64), KeyLength (min 32, max 128).",
            ],
            [
              "ProviderConfig",
              "Per-provider OAuth credentials (ClientID, ClientSecret, RedirectURL, Scopes, Enabled), Apple keys (TeamID, KeyID, PrivateKey), Entra Tenant (mandatory when enabled)/TrustedTenants/JWKSCacheTTL, and Facebook GraphVersion/AssertEmailVerified.",
            ],
            [
              "OAuthConfig",
              "Providers map, typed provider sections (Microsoft, Facebook, Discord, X), StateCookieName, StateCookiePath, StateTTL, StateSecret (min 32 bytes), TokenKEK, CallbackBaseURL, StateCookieSameSite. StateCookiePath follows the same cover-/auth rule as SessionCookiePath and fails with autherr.ErrOAuthStateCookiePathInvalid.",
            ],
            [
              "RequestTimeout (30s)",
              "Per-request execution deadline in the default handler chain. Zero resolves to the 30s default, the accepted range is 1s-60s, and the guard cannot be disabled by configuration. Expiry produces a 503 timeout response.",
            ],
            [
              "SessionCookiePath (\"/\")",
              "Cookie Path for the session; must cover the mounted /auth family. / and /auth are accepted; narrower values such as /auth/oauth are rejected with autherr.ErrSessionCookiePathInvalid.",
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
              "FrameOptions (\"DENY\"/\"SAMEORIGIN\"), ReferrerPolicy, ContentSecurityPolicy, HSTSMaxAge, EnableHSTS, HSTSIncludeSubdomains, HSTSPreload.",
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

        <Callout variant="security" title="slog.LogValuer & Stringer redaction">
          <p>
            <code className="font-mono text-[12px]">ProviderConfig</code>,{" "}
            <code className="font-mono text-[12px]">OAuthConfig</code>, and{" "}
            <code className="font-mono text-[12px]">TOTPConfig</code> implement{" "}
            <code className="font-mono text-[12px]">slog.LogValuer</code> (
            <code className="font-mono text-[12px]">LogValue()</code>),{" "}
            <code className="font-mono text-[12px]">fmt.Stringer</code>, and{" "}
            <code className="font-mono text-[12px]">fmt.GoStringer</code>.
            Secrets (<code className="font-mono text-[12px]">ClientSecret</code>,{" "}
            <code className="font-mono text-[12px]">PrivateKey</code>,{" "}
            <code className="font-mono text-[12px]">StateSecret</code>,{" "}
            <code className="font-mono text-[12px]">TokenKEK</code>,{" "}
            <code className="font-mono text-[12px]">EncryptionKey</code>,{" "}
            <code className="font-mono text-[12px]">Keyring</code>) render as{" "}
            <code className="font-mono text-[12px]">[REDACTED]</code> when
            non-empty.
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
            ["WithStore(store)", "Sets Pinger if not already set (pure assembler; does not construct services)."],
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
              "WithRateLimiters(login, reset, signup)",
              "Attaches account-tier ratelimit.RateLimiter instances.",
            ],
            [
              "WithIPRateLimiters(loginIP, resetIP, signupIP)",
              "Attaches IP-tier ratelimit.RateLimiter instances.",
            ],
            [
              "WithOAuthIPLimiters(oauthIP)",
              "Attaches an IP-tier ratelimit.RateLimiter for OAuth initiate/callback routes.",
            ],
            [
              "WithTOTPService(svc)",
              "Attaches a totp.Service to Handler.",
            ],
            [
              "WithTOTPLimiter(limiter)",
              "Accepts a ratelimit.RateLimiter for TOTP verification routes.",
            ],
            [
              "RequestTimeout(d)",
              "Wraps the chain with http.TimeoutHandler; expiry writes 503 with the fixed body {\"code\":\"INTERNAL_ERROR\",\"message\":\"request timed out\"}.",
            ],
            [
              "NewUserHandler(svc, resolver, opts...)",
              "0.6.0 removed the config.Config parameter; resolver may be nil (socket peer). Options: WithUserConfig, WithUserProfileLimiters, WithUserProfileIPLimiters, WithUserDeleteLimiters, WithUserDeleteIPLimiters. It passes the resolved client IP and user agent into user.Service.UpdateProfile / DeleteAccount, whose signatures gained those parameters in 0.6.0; profile responses carry Cache-Control: no-store.",
            ],
            [
              "NewAuditHandler(svc, opts...)",
              "0.6.0 removed the config.Config parameter. Options: WithAuditHandlerIPResolver, WithAuditHandlerLimiters, WithAuditHandlerIPLimiters.",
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
              "Attaches a *passkey.Service for the WebAuthn / passkey routes.",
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
            [
              "Dedicated limiter options",
              "WithResendLimiters, WithProfileLimiters, WithDeleteLimiters, WithSessionLimiters, WithLogoutLimiters, WithPasskeyRegisterLimiters, WithAuditLimiters, WithMagicLinkLimiters, and their IP-tier variants; see /docs/rate-limiting.",
            ],
          ]}
        />

        <p>
          <code className="font-mono text-[13px] text-zinc-200">handler.New</code>{" "}
          wraps the mux with{" "}
          <code className="font-mono text-[13px] text-zinc-200">SecurityHeaders</code>,{" "}
          <code className="font-mono text-[13px] text-zinc-200">CORS</code>,{" "}
          <code className="font-mono text-[13px] text-zinc-200">RequestTimeout</code>, and{" "}
          <code className="font-mono text-[13px] text-zinc-200">Recovery</code> in
          that order.
        </p>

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
            [
              "RawSessionIDFromContext(ctx) (string, bool)",
              "Extracts the raw session token stored under an unexported redactedToken wrapper.",
            ],
          ]}
        />

        <Callout variant="note" title="Middleware & context guarantees">
          <p>
            <code className="font-mono text-[12px]">RequireAuth</code> enforces
            transport binding (cookie sessions only via cookie; bearer sessions
            only via{" "}
            <code className="font-mono text-[12px]">Authorization: Bearer</code>)
            and stores the raw token in context as{" "}
            <code className="font-mono text-[12px]">redactedToken</code> so
            dumping context values does not leak raw tokens.{" "}
            <code className="font-mono text-[12px]">SecurityHeaders</code> locks
            baseline headers at write time;{" "}
            <code className="font-mono text-[12px]">Recovery</code> catches
            panics and writes{" "}
            <code className="font-mono text-[12px]">INTERNAL_ERROR</code> unless
            the response is already committed.
          </p>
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
func WriteHTTP(w http.ResponseWriter, err error)`}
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
          <code className="font-mono text-[12px]">autherr.WriteJSON</code>, so
          their responses use the canonical envelope instead of ad-hoc{" "}
          <code className="font-mono text-[12px]">{"{\"error\"}"}</code> bodies,
          and known auth errors keep their canonical status.
        </p>

        <Callout variant="warning" title="Wire sanitization rules in WriteJSON">
          <p>
            <code className="font-mono text-[12px]">WriteJSON</code> (and its
            alias <code className="font-mono text-[12px]">WriteHTTP</code>)
            normalizes{" "}
            <code className="font-mono text-[12px]">SESSION_NOT_FOUND</code> and{" "}
            <code className="font-mono text-[12px]">SESSION_EXPIRED</code> to{" "}
            <code className="font-mono text-[12px]">SESSION_INVALID</code> (401)
            on the wire. Any error mapping to HTTP{" "}
            <code className="font-mono text-[12px]">500</code> — including{" "}
            <code className="font-mono text-[12px]">DATABASE_ADAPTER_FAILED</code>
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
          </p>
          <p>
            <code className="font-mono text-[12px]">RequestTimeout</code> is the
            one response whose status (503) is fixed by the middleware body
            while its <code className="font-mono text-[12px]">code</code> field
            is{" "}
            <code className="font-mono text-[12px]">INTERNAL_ERROR</code>.
          </p>
        </Callout>

        <JsonDrawer
          title="Sanitized 500 wire payload"
          status={500}
          statusLabel="INTERNAL_ERROR"
          data={{ code: "INTERNAL_ERROR", message: "internal server error" }}
        />
      </Section>
    </div>
  );
}
