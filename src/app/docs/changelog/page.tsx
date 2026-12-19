import Link from "next/link";
import { Callout, Code, KeyTable, PageHeader, Section } from "@/components";

export default function Changelog() {
  return (
    <div>
      <PageHeader
        kicker="Changelog"
        title="Changelog"
        lede="Release notes and migration guidance for GO-Auth. v0.7.0 is the current release: seven breaking changes, the uuid.UUID identifier decision, and six patch fixes. The v0.6.0 and v0.5.0 records below are preserved as history."
      />
      <Section title="v0.7.0">
        <p>
          v0.7.0 is a breaking release. Seven behaviour changes need code or
          configuration migration before you bump the module pin:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            unexported <code>goauth.Auth</code> fields behind fail-closed
            accessors with a <code>passkey.Service</code> interface
          </li>
          <li>
            nested <code>config.Config</code> and <code>ProviderConfig</code>{" "}
            groups
          </li>
          <li>
            secure-zero <code>Disable*</code> opt-out flags
          </li>
          <li>
            a single <code>ratelimit.RateLimiters</code> value passed to{" "}
            <code>WithRateLimiters</code>
          </li>
          <li>
            removal of <code>handler.RawSessionIDFromContext</code>
          </li>
          <li>
            narrower <code>db.CoreStore</code> and capability-bundle store
            parameters
          </li>
          <li>
            removed error aliases, delete-method row counts, and{" "}
            <code>autherr.CodeInvalidConfig</code> nil-store errors
          </li>
        </ul>
        <p>
          The <code>uuid.UUID</code> decision and six patch fixes follow below.
        </p>
        <Callout variant="warning" title="Read the breaking changes first">
          <p>
            Do not bump to v0.7.0 until you have worked through the{" "}
            <a
              href="#v0-7-0-breaking-changes"
              className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
            >
              breaking changes
            </a>{" "}
            below and the{" "}
            <a
              href="#upgrading-from-v0-6-0"
              className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
            >
              upgrade checklist
            </a>
            . Removed helpers, changed signatures, and narrowed store
            parameters fail with a compile error or fail closed at runtime, not
            a warning.
          </p>
        </Callout>
      </Section>
      <Section title="v0.7.0 breaking changes">
        <p>
          Each topic below names the removed or changed surface, shows the old
          shape and the v0.7.0 replacement, and states what fails if you skip
          the migration.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          1. Auth fields are unexported and accessors fail closed
        </h3>
        <p>
          Every exported field on <code>goauth.Auth</code> is gone. The store
          is held as <code>db.CoreStore</code>, the services are private, and
          callers read them through ten accessors:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>Handler() http.Handler</code>
          </li>
          <li>
            <code>AuthService() auth.Service</code>
          </li>
          <li>
            <code>SessionService() session.Service</code>
          </li>
          <li>
            <code>UserService() user.Service</code>
          </li>
          <li>
            <code>AuditService() audit.Service</code>
          </li>
          <li>
            <code>PasskeyService() passkey.Service</code>
          </li>
          <li>
            <code>MagicLinkService() magiclink.Service</code>
          </li>
          <li>
            <code>SessionHandler() *handler.SessionHandler</code>
          </li>
          <li>
            <code>OAuthService() oauth.Service</code>
          </li>
          <li>
            <code>TOTPService() totp.Service</code>
          </li>
        </ul>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            Each accessor fails closed when <code>Auth</code> or the field is
            nil instead of returning nil or panicking. Service accessors return
            unexported stubs whose errors carry{" "}
            <code>autherr.CodeInvalidConfig</code> (for example{" "}
            <code>&quot;session is not configured&quot;</code>).
          </li>
          <li>
            <code>Handler()</code> returns a fail-closed stub that answers 500.
          </li>
          <li>
            <code>SessionHandler()</code> returns{" "}
            <code>handler.NewSessionHandler(nil, nil)</code>.
          </li>
          <li>
            <code>PurgeExpiredSessions(ctx context.Context) (int64, error)</code>{" "}
            returns <code>(0, errSessionNotConfigured)</code> when the session
            service is nil.
          </li>
        </ul>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>passkey.Service</code> is now an interface with{" "}
            <code>BeginRegistration</code>, <code>FinishRegistration</code>,{" "}
            <code>BeginLogin</code>, <code>FinishLogin</code>,{" "}
            <code>ListCredentials</code>, and <code>DeleteCredential</code>.
          </li>
          <li>
            <code>passkey.NewService(cfg config.WebAuthnConfig, store
            db.PasskeyStore, hookDispatcher *hooks.Dispatcher, hookCfg
            *hooks.Hooks, auditSvc audit.Service) (Service, error)</code>{" "}
            returns the interface.
          </li>
          <li>
            <code>totp.Service</code> gains{" "}
            <code>RetryAfter(userID uuid.UUID) time.Duration</code>; the
            unconfigured stub returns <code>0</code>.
          </li>
          <li>
            Old field selectors, <code>*passkey.Service</code> values, and
            custom <code>totp.Service</code> implementations without{" "}
            <code>RetryAfter</code> fail to compile.
          </li>
        </ul>
        <p>
          See the{" "}
          <Link
            href="/docs/api-reference/core"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            core API reference
          </Link>
          .
        </p>
        <Code
          lang="go"
          code={`// before
var authSvc auth.Service = app.Auth
var passkeySvc *passkey.Service = app.Passkey

// after
authSvc := app.AuthService()
passkeySvc := app.PasskeyService() // passkey.Service interface

// nil or unconfigured Auth fails closed, never nil-dereferences:
var a *goauth.Auth
_ = a.Handler()                       // fail-closed http.Handler (500)
n, err := a.PurgeExpiredSessions(ctx) // 0, CodeInvalidConfig
_ = n`}
        />
        <Code
          lang="go"
          code={`// passkey.Service is an interface; NewService returns (Service, error).
svc, err := passkey.NewService(
    cfg.WebAuthn,
    passkeyStore,
    hookDispatcher,
    &cfg.Hooks,
    auditSvc,
)
if err != nil {
    // CodeInvalidConfig when the store is nil
}

// custom totp.Service implementations must add RetryAfter:
func (s *customTOTP) RetryAfter(userID uuid.UUID) time.Duration { return 0 }`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          2. Config settings are grouped into nested structs
        </h3>
        <p>
          Flat <code>config.Config</code> fields are replaced by nested groups
          with the same settings:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>Config.Password PasswordConfig</code> (<code>MinLength</code>,{" "}
            <code>MaxLength</code>, <code>DisableEmailVerification</code>,{" "}
            <code>VerificationTokenExpiry</code>,{" "}
            <code>ResetTokenExpiry</code>)
          </li>
          <li>
            <code>Config.Session SessionConfig</code> (<code>IdleTimeout</code>,{" "}
            <code>AbsoluteMaxAge</code>, <code>CookieName</code>,{" "}
            <code>CookieDomain</code>, <code>CookiePath</code>,{" "}
            <code>DisableSessionCookieSecure</code>,{" "}
            <code>CookieSameSite</code>)
          </li>
          <li>
            <code>Config.CSRF CSRFConfig</code> (<code>CookieName</code>,{" "}
            <code>HeaderName</code>, <code>CookieMaxAge</code>)
          </li>
          <li>
            <code>Config.RateLimit RateLimitConfig</code> (windows, maxima,
            per-IP maxima, and <code>CleanupTick</code>)
          </li>
        </ul>
        <p>
          Provider settings move under <code>ProviderConfig</code>:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>ProviderConfig.Apple AppleConfig</code> (<code>TeamID</code>,{" "}
            <code>KeyID</code>, <code>PrivateKey</code>)
          </li>
          <li>
            <code>ProviderConfig.Entra EntraConfig</code> (<code>Tenant</code>,{" "}
            <code>TrustedTenants</code>, <code>JWKSCacheTTL</code>)
          </li>
          <li>
            <code>ProviderConfig.Facebook FacebookProviderConfig</code>{" "}
            (<code>GraphVersion</code>, <code>AssertEmailVerified</code>)
          </li>
        </ul>
        <p>
          The nested provider configs implement <code>LogValue()</code> so
          structured logs carry named fields with secret values rendered as{" "}
          <code>[REDACTED]</code> when non-empty, and provider configs mask
          secrets in formatted output.
        </p>
        <p>
          The dead <code>MongoDBConfig.AllowNonTransactionalMongo</code> field
          is removed; <code>MongoDBConfig</code> keeps only{" "}
          <code>Database</code>, <code>DatabaseName</code>,{" "}
          <code>ConnectTimeout</code>, <code>ServerSelectionTimeout</code>, and{" "}
          <code>MaxConnIdleTime</code>. Old flat selectors fail to compile. See{" "}
          <Link
            href="/docs/configuration"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            configuration
          </Link>
          .
        </p>
        <Code
          lang="go"
          code={`// before
cfg := config.DefaultConfig()
cfg.PasswordMinLength = 12
cfg.PasswordMaxLength = 128
cfg.VerificationTokenExpiry = 30 * time.Minute
cfg.PasswordResetTokenExpiry = 30 * time.Minute
cfg.SessionIdleTimeout = 30 * time.Minute
cfg.SessionAbsoluteMaxAge = 24 * time.Hour
cfg.SessionCookieName = "sid"
cfg.SessionCookieDomain = ""
cfg.SessionCookiePath = "/"
cfg.SessionCookieSecure = true
cfg.SessionCookieSameSite = http.SameSiteLaxMode
cfg.CSRFCookieName = "csrf_token"
cfg.CSRFHeaderName = "X-CSRF-Token"
cfg.CSRFCookieMaxAge = 24 * time.Hour
cfg.RateLimitLoginWindow = 15 * time.Minute
cfg.RateLimitLoginMax = 10
cfg.RateLimitLoginIPMax = 100
cfg.RateLimitCleanupTick = 5 * time.Minute
cfg.MongoDB.AllowNonTransactionalMongo = true

// after
cfg := config.DefaultConfig()
cfg.Password.MinLength = 12
cfg.Password.MaxLength = 128
cfg.Password.VerificationTokenExpiry = 30 * time.Minute
cfg.Password.ResetTokenExpiry = 30 * time.Minute
cfg.Session.IdleTimeout = 30 * time.Minute
cfg.Session.AbsoluteMaxAge = 24 * time.Hour
cfg.Session.CookieName = "sid"
cfg.Session.CookieDomain = ""
cfg.Session.CookiePath = "/"
cfg.Session.DisableSessionCookieSecure = false // zero value keeps Secure on
cfg.Session.CookieSameSite = http.SameSiteLaxMode
cfg.CSRF.CookieName = "csrf_token"
cfg.CSRF.HeaderName = "X-CSRF-Token"
cfg.CSRF.CookieMaxAge = 24 * time.Hour
cfg.RateLimit.LoginWindow = 15 * time.Minute
cfg.RateLimit.LoginMax = 10
cfg.RateLimit.LoginIPMax = 100
cfg.RateLimit.CleanupTick = 5 * time.Minute
// MongoDBConfig.AllowNonTransactionalMongo removed.`}
        />
        <Code
          lang="go"
          code={`// before — flat provider fields on config.ProviderConfig
provider := config.ProviderConfig{
    ClientID:     "your-client-id",
    ClientSecret: "your-client-secret",
    Enabled:      true,
    TeamID:       "your-team-id",
    KeyID:        "your-key-id",
    PrivateKey:   privateKeyPEM, // never commit real key material
}

// after — per-provider nested config
provider := config.ProviderConfig{
    ClientID:     "your-client-id",
    ClientSecret: "your-client-secret",
    Enabled:      true,
    Apple: config.AppleConfig{
        TeamID:     "your-team-id",
        KeyID:      "your-key-id",
        PrivateKey: privateKeyPEM, // excluded from JSON via json:"-"
    },
    Entra: config.EntraConfig{
        Tenant:         "common",
        TrustedTenants: []string{},
        JWKSCacheTTL:   24 * time.Hour,
    },
    Facebook: config.FacebookProviderConfig{
        GraphVersion:        "v19.0",
        AssertEmailVerified: false,
    },
}`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          3. Secure-zero Disable* flags replace opt-in security booleans
        </h3>
        <p>
          Four opt-in security booleans are inverted into opt-out flags whose
          zero value is secure:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>RequireEmailVerification</code> becomes{" "}
            <code>Password.DisableEmailVerification</code>
          </li>
          <li>
            <code>SessionCookieSecure</code> becomes{" "}
            <code>Session.DisableSessionCookieSecure</code>
          </li>
          <li>
            <code>SecurityHeaders.EnableHSTS</code> becomes{" "}
            <code>SecurityHeaders.DisableHSTS</code>
          </li>
          <li>
            <code>SecurityHeaders.HSTSIncludeSubdomains</code> becomes{" "}
            <code>SecurityHeaders.DisableHSTSIncludeSubdomains</code>
          </li>
        </ul>
        <p>
          Leaving each flag <code>false</code> keeps the protection on: email
          verification remains required, session cookies remain{" "}
          <code>Secure</code>, and HSTS with <code>includeSubDomains</code> is
          emitted. Setting a flag to <code>true</code> opts out of the
          protection and is never a way to enable security.
        </p>
        <p>
          <code>Validate()</code> logs a warning for{" "}
          <code>DisableEmailVerification</code> and{" "}
          <code>DisableSessionCookieSecure</code>. A{" "}
          <code>SameSite=None</code> OAuth state cookie still forces{" "}
          <code>Secure</code>.
        </p>
        <p>
          Separately, <code>ProviderConfig.ClientSecret</code> and{" "}
          <code>AppleConfig.PrivateKey</code> now carry{" "}
          <code>{'json:"-"'}</code>, so marshaling a config to JSON does not
          leak them; <code>LogValue()</code> redaction remains in force.
        </p>
        <Callout variant="security" title="Secure by default">
          <p>
            The zero value of every <code>Disable*</code> flag keeps its
            protection enabled. <code>true</code> is always an explicit
            opt-out — never describe or treat it as enabling security. The
            two warning flags (<code>DisableEmailVerification</code> and{" "}
            <code>DisableSessionCookieSecure</code>) are logged during
            validation but are honored as given.
          </p>
        </Callout>
        <Code
          lang="go"
          code={`// before — true enabled the protection
cfg.RequireEmailVerification = true
cfg.SessionCookieSecure = true
cfg.SecurityHeaders.EnableHSTS = true
cfg.SecurityHeaders.HSTSIncludeSubdomains = true

// after — false (zero value) keeps the protection; true opts out
cfg.Password.DisableEmailVerification = false
cfg.Session.DisableSessionCookieSecure = false
cfg.SecurityHeaders.DisableHSTS = false
cfg.SecurityHeaders.DisableHSTSIncludeSubdomains = false

// Local plain-HTTP development opt-out; Validate() logs a warning:
cfg.Session.DisableSessionCookieSecure = true

// Secrets excluded from JSON marshaling (fields declare json:"-"):
//   config.ProviderConfig.ClientSecret
//   config.AppleConfig.PrivateKey
// LogValue() renders non-empty secrets as [REDACTED].`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          4. Rate-limiter options consolidate into ratelimit.RateLimiters
        </h3>
        <p>
          The per-endpoint limiter options are replaced by one 24-field{" "}
          <code>ratelimit.RateLimiters</code> struct:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>Login</code>
          </li>
          <li>
            <code>LoginIP</code>
          </li>
          <li>
            <code>Signup</code>
          </li>
          <li>
            <code>SignupIP</code>
          </li>
          <li>
            <code>Reset</code>
          </li>
          <li>
            <code>ResetIP</code>
          </li>
          <li>
            <code>Resend</code>
          </li>
          <li>
            <code>ResendIP</code>
          </li>
          <li>
            <code>Profile</code>
          </li>
          <li>
            <code>ProfileIP</code>
          </li>
          <li>
            <code>Delete</code>
          </li>
          <li>
            <code>DeleteIP</code>
          </li>
          <li>
            <code>Session</code>
          </li>
          <li>
            <code>SessionIP</code>
          </li>
          <li>
            <code>Logout</code>
          </li>
          <li>
            <code>LogoutIP</code>
          </li>
          <li>
            <code>OAuthIP</code>
          </li>
          <li>
            <code>TOTP</code>
          </li>
          <li>
            <code>MagicLink</code>
          </li>
          <li>
            <code>MagicLinkIP</code>
          </li>
          <li>
            <code>PasskeyRegister</code>
          </li>
          <li>
            <code>PasskeyRegisterIP</code>
          </li>
          <li>
            <code>Audit</code>
          </li>
          <li>
            <code>AuditIP</code>
          </li>
        </ul>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            Each field needs its own limiter instance.
          </li>
          <li>
            Assigning one instance to two fields merges their buckets into one
            quota.
          </li>
          <li>
            Custom limiters are caller-owned: <code>Auth.Close</code> does not
            close them or stop their cleanup goroutines.
          </li>
        </ul>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            At the root,{" "}
            <code>goauth.WithRateLimiters(l ratelimit.RateLimiters) Option</code>{" "}
            overwrites non-nil fields, so repeated calls compose field by field.
          </li>
          <li>
            Nil and typed-nil fields leave the prior value in place.
          </li>
          <li>
            The library default is resolved from <code>cfg.RateLimit</code> and
            feature config when nothing set it earlier.
          </li>
        </ul>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            On the handler,{" "}
            <code>
              handler.WithRateLimiters(l ratelimit.RateLimiters) Option
            </code>{" "}
            assigns every field.
          </li>
          <li>
            A second call wholly replaces the first.
          </li>
          <li>
            Nil fields leave the matching endpoint unthrottled.
          </li>
          <li>
            <code>Session</code> and <code>SessionIP</code> are the exception:
            a nil value keeps a pre-attached <code>SessionHandler</code>&apos;s
            limiters.
          </li>
        </ul>
        <p>
          Six standalone sub-handler options take the same struct and read only
          their own fields:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>handler.WithAuthRateLimiters</code>
          </li>
          <li>
            <code>handler.WithSessionHandlerRateLimiters</code>
          </li>
          <li>
            <code>handler.WithPasskeyHandlerRateLimiters</code>
          </li>
          <li>
            <code>handler.WithUserRateLimiters</code>
          </li>
          <li>
            <code>handler.WithAuditHandlerRateLimiters</code>
          </li>
          <li>
            <code>handler.WithMagicLinkHandlerRateLimiters</code>
          </li>
        </ul>
        <p>
          The <code>MagicLink</code> and <code>MagicLinkIP</code> limiters are
          now customizable through <code>WithRateLimiters</code> at both
          layers.
        </p>
        <p>
          This replaces 54 removed <code>func With*</code> declarations: 18 in{" "}
          <code>goauth.go</code> and 36 in the <code>handler</code> package (19{" "}
          <code>handler/handler.go</code>, 6 <code>handler/auth.go</code>, 2{" "}
          <code>handler/session.go</code>, 2 <code>handler/passkey.go</code>, 4{" "}
          <code>handler/user.go</code>, 2 <code>handler/audit.go</code>, and 1{" "}
          <code>handler/magic_link.go</code>), matching the upstream changelog
          count of 54 rate-limiter options.
        </p>
        <p>
          Removed option calls fail to compile. See{" "}
          <Link
            href="/docs/rate-limiting"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            rate limiting
          </Link>
          .
        </p>
        <Code
          lang="go"
          code={`// before
app, err := goauth.NewWithStore(store, cfg,
    goauth.WithRateLimiters(loginLim, resetLim, signupLim),
    goauth.WithIPRateLimiters(loginIPLim, resetIPLim, signupIPLim),
    goauth.WithTOTPLimiter(totpLim),
)
h := handler.New(cfg, authSvc,
    handler.WithRateLimiters(loginLim, resetLim, signupLim),
    handler.WithIPRateLimiters(loginIPLim, resetIPLim, signupIPLim),
    handler.WithMagicLinkLimiters(magicLim, magicIPLim),
)

// after
limiters := ratelimit.RateLimiters{
    Login:       loginLim,
    LoginIP:     loginIPLim,
    Reset:       resetLim,
    ResetIP:     resetIPLim,
    Signup:      signupLim,
    SignupIP:    signupIPLim,
    TOTP:        totpLim,
    MagicLink:   magicLim,
    MagicLinkIP: magicIPLim,
}
app, err := goauth.NewWithStore(store, cfg, goauth.WithRateLimiters(limiters))
h := handler.New(cfg, authSvc, handler.WithRateLimiters(limiters))

// Standalone sub-handler options also take the struct:
authH := handler.NewAuthHandler(authSvc, handler.WithAuthRateLimiters(limiters))`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          5. Raw session token context helper removed
        </h3>
        <p>
          Exported <code>handler.RawSessionIDFromContext(ctx) (string, bool)</code>{" "}
          is removed; the raw session token is never exposed through exported
          request-context accessors.
        </p>
        <p>
          <code>handler.SessionIDFromContext(ctx context.Context) (uuid.UUID,
          bool)</code> remains and returns the session record ID, not the raw
          token. Callers holding a request context must switch to{" "}
          <code>SessionIDFromContext</code>; old calls fail to compile.
        </p>
        <p>
          See{" "}
          <Link
            href="/docs/sessions"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            sessions
          </Link>
          .
        </p>
        <Code
          lang="go"
          code={`// before
rawID, ok := handler.RawSessionIDFromContext(r.Context())

// after
sessionID, ok := handler.SessionIDFromContext(r.Context())
if !ok {
    // no authenticated session identifier in context
}
_ = sessionID // session record ID (uuid.UUID), not the raw session token`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          6. Store parameters narrow to db.CoreStore and capability bundles
        </h3>
        <p>
          <code>db.CoreStore</code> is the always-required substrate, and
          optional capabilities are six separate interfaces. Service
          constructors take only their own bundle:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>goauth.NewWithStore(store db.CoreStore, cfg config.Config, opts
            ...Option) (*Auth, error)</code> accepts <code>db.CoreStore</code>.
          </li>
          <li>
            <code>(*Auth).Store()</code> returns <code>db.CoreStore</code>.
          </li>
          <li>
            <code>audit.NewService(store db.AuditStore)</code>
          </li>
          <li>
            <code>auth.NewWithStore(cfg config.Config, store db.CoreStore,
            dispatcher EmailDispatcher)</code>
          </li>
          <li>
            <code>magiclink.Dependencies.Store</code> as{" "}
            <code>db.MagicLinkBackingStore</code> with{" "}
            <code>MagicLinkStore db.MagicLinkTokenStore</code>
          </li>
          <li>
            <code>passkey.NewService(cfg config.WebAuthnConfig, store
            db.PasskeyStore, ...)</code>
          </li>
          <li>
            <code>session.NewServiceWithStore(store db.CoreStore, cfg
            *config.Config)</code>
          </li>
          <li>
            <code>totp.NewServiceWithStore(store db.TwoFactorStore, cfg
            config.TOTPConfig, ...)</code>
          </li>
          <li>
            <code>user.NewService(store db.AccountStore, ...)</code>
          </li>
          <li>
            <code>oauth.NewServiceWithRegistry(store db.Store, sessionSvc
            session.Service, registry Registry, cfg *config.Config) (Service,
            error)</code> still takes the full <code>db.Store</code>; only its
            unexported helper takes <code>db.OAuthStore</code>.
          </li>
        </ul>
        <p>
          <code>handler.WithStore(pinger Pinger)</code> wires the health-check
          when no explicit <code>handler.WithPinger(pinger Pinger)</code> is
          set.
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            A nil store returns <code>autherr.CodeInvalidConfig</code>.
          </li>
          <li>
            A non-nil store missing a required bundle fails boot with{" "}
            <code>autherr.CodeDatabaseError</code> and message{" "}
            <code>{'store does not implement db.<Bundle>'}</code>.
          </li>
          <li>
            <code>db.AuditStore</code> and <code>db.AccountStore</code> are
            checked unconditionally.
          </li>
          <li>
            <code>db.PasskeyStore</code> (WebAuthn enabled),{" "}
            <code>db.Store</code> (OAuth configured),{" "}
            <code>db.TwoFactorStore</code> (TOTP configured), and{" "}
            <code>db.MagicLinkBackingStore</code> (magic links enabled) are
            checked only when the feature is enabled or configured.
          </li>
        </ul>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>db.CoreStore</code> is always required: <code>Users()</code>,{" "}
            <code>Sessions()</code>, <code>VerificationTokens()</code>,{" "}
            <code>PasswordResetTokens()</code>, <code>ClaimedEmails()</code>,{" "}
            <code>Transaction(ctx, fn func(txStore Store) error) error</code>,{" "}
            <code>Ping(ctx)</code>, <code>Close()</code>.
          </li>
          <li>
            <code>db.OAuthStore</code>: <code>Users()</code>,{" "}
            <code>Sessions()</code>, <code>ClaimedEmails()</code>,{" "}
            <code>OAuthAccounts()</code>, <code>Transaction(...)</code>;
            required when OAuth providers are configured.
          </li>
          <li>
            <code>db.TwoFactorStore</code>: <code>Users()</code>,{" "}
            <code>TOTP()</code>, <code>Transaction(...)</code>; required when
            TOTP is configured.
          </li>
          <li>
            <code>db.AccountStore</code>: <code>Users()</code>,{" "}
            <code>Sessions()</code>, <code>VerificationTokens()</code>,{" "}
            <code>PasswordResetTokens()</code>, <code>ClaimedEmails()</code>,{" "}
            <code>AuditLogs()</code>, <code>Transaction(...)</code>; required by{" "}
            <code>user.NewService</code>.
          </li>
          <li>
            <code>db.MagicLinkBackingStore</code>: <code>Users()</code>,{" "}
            <code>Sessions()</code>, <code>VerificationTokens()</code>,{" "}
            <code>ClaimedEmails()</code>, <code>MagicLinkTokens()</code>,{" "}
            <code>Transaction(...)</code>; required when magic links are
            enabled.
          </li>
          <li>
            <code>db.PasskeyStore</code>: <code>Users()</code>,{" "}
            <code>WebAuthn()</code>; required when WebAuthn is enabled.
          </li>
          <li>
            <code>db.AuditStore</code>: <code>AuditLogs()</code>; required by{" "}
            <code>audit.NewService</code>.
          </li>
          <li>
            <code>db.Store</code>: <code>CoreStore</code> plus{" "}
            <code>OAuthAccounts()</code>, <code>TOTP()</code>,{" "}
            <code>AuditLogs()</code>, <code>WebAuthn()</code>,{" "}
            <code>MagicLinkTokens()</code>; still required by{" "}
            <code>oauth.NewServiceWithRegistry</code>.
          </li>
        </ul>
        <p>
          See{" "}
          <Link
            href="/docs/database"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            database
          </Link>
          .
        </p>
        <Code
          lang="go"
          code={`// before
app, err := goauth.NewWithStore(store, cfg) // store was db.Store

// after
app, err := goauth.NewWithStore(coreStore, cfg) // store is db.CoreStore
if err != nil {
    // CodeInvalidConfig: nil coreStore
    // CodeDatabaseError: an enabled feature's capability bundle is missing
}
core := app.Store() // db.CoreStore

// Service constructors take only their bundle:
auditSvc, err := audit.NewService(store) // db.AuditStore
userSvc, err := user.NewService(store, auditSvc, hookDisp, h) // db.AccountStore
sessionSvc, err := session.NewServiceWithStore(store, &cfg) // db.CoreStore
totpSvc, err := totp.NewServiceWithStore(store, cfg.TOTP, hashParams, limiter, logger) // db.TwoFactorStore
passkeySvc, err := passkey.NewService(cfg.WebAuthn, store, hookDisp, &cfg.Hooks, auditSvc) // db.PasskeyStore
oauthSvc, err := oauth.NewServiceWithRegistry(fullStore, sessionSvc, registry, &cfg) // still db.Store

// Health check takes a Pinger instead of a full store:
h := handler.New(cfg, authSvc, handler.WithStore(coreStore), handler.WithPinger(coreStore))`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          7. Error aliases, delete counts, and nil-store error code polished
        </h3>
        <p>
          Four alias sentinels are removed in favor of the canonical names:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>autherr.ErrInvalidCookieName</code> becomes{" "}
            <code>autherr.ErrSessionCookieNameInvalid</code>
          </li>
          <li>
            <code>ErrInvalidCookiePath</code> becomes{" "}
            <code>ErrSessionCookiePathInvalid</code>
          </li>
          <li>
            <code>ErrInvalidCookieDomain</code> becomes{" "}
            <code>ErrSessionCookieDomainInvalid</code>
          </li>
          <li>
            <code>ErrInvalidSession</code> becomes <code>ErrSessionInvalid</code>
          </li>
        </ul>
        <p>
          <code>autherr.WriteHTTP</code> is removed;{" "}
          <code>autherr.WriteJSON(w http.ResponseWriter, err error)</code> is
          the canonical writer.
        </p>
        <p>
          Five delete methods now return <code>(int64, error)</code>, where the
          count is the affected row count:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>SessionStore.Delete</code>
          </li>
          <li>
            <code>SessionStore.DeleteByUserID</code>
          </li>
          <li>
            <code>SessionStore.DeleteExpiredByUserID</code>
          </li>
          <li>
            <code>VerificationTokenStore.DeleteByUserID</code>
          </li>
          <li>
            <code>PasswordResetTokenStore.DeleteByUserID</code>
          </li>
        </ul>
        <p>
          A nil store passed to a service constructor now returns{" "}
          <code>autherr.CodeInvalidConfig</code> instead of{" "}
          <code>CodeDatabaseError</code>:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>goauth.NewWithStore</code>
          </li>
          <li>
            <code>audit.NewService</code>
          </li>
          <li>
            <code>auth.NewWithStore</code>
          </li>
          <li>
            <code>magiclink.NewService</code> (both{" "}
            <code>Dependencies.Store</code> and <code>MagicLinkStore</code>{" "}
            guards)
          </li>
          <li>
            <code>oauth.NewServiceWithRegistry</code> (via its store guard)
          </li>
          <li>
            <code>passkey.NewService</code>
          </li>
          <li>
            <code>session.NewServiceWithStore</code>
          </li>
          <li>
            <code>totp.NewServiceWithStore</code>
          </li>
          <li>
            <code>user.NewService</code>
          </li>
        </ul>
        <p>
          Exception: <code>totp.RewrapSecrets</code> keeps{" "}
          <code>autherr.CodeDatabaseError</code> for a nil store.
        </p>
        <p>
          Removed names and old delete signatures fail to compile. See{" "}
          <Link
            href="/docs/errors"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            error handling
          </Link>
          .
        </p>
        <Code
          lang="go"
          code={`// before
var err error = autherr.ErrInvalidCookieName
autherr.WriteHTTP(w, err)
err = sessions.Delete(ctx, sessionID) // error only

// after
var err error = autherr.ErrSessionCookieNameInvalid
autherr.WriteJSON(w, err)
count, err := sessions.Delete(ctx, sessionID) // affected row count

// Nil-store constructor error code changed:
svc, err := audit.NewService(nil)
// v0.6.0: CodeDatabaseError; v0.7.0: CodeInvalidConfig ("store is required")
// Exception: totp.RewrapSecrets(ctx, nil, cfg.TOTP, logger) keeps CodeDatabaseError.`}
        />
      </Section>
      <Section title="v0.7.0 notes & fixes">
        <p>
          The minor change records the uuid decision for v1, followed by six
          patch fixes: three docs or test-only corrections and three runtime
          fixes.
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Minor: uuid.UUID is the intentional v1 identifier type
        </h3>
        <p>The choice of identifier type for v1 is intentional:</p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>github.com/google/uuid</code> <code>uuid.UUID</code> (v1.6.0
            across all four modules) is intentionally retained as the public
            identifier type for v1.
          </li>
          <li>
            <code>uuid.Nil</code> is the unset sentinel: middleware and service
            guards reject it, and identifiers parsed from untrusted strings
            must be parsed with <code>uuid.Parse</code> and then checked
            against <code>uuid.Nil</code>.
          </li>
          <li>
            Plain <code>string</code> was rejected because it erases the typed
            distinction between identifier fields and ordinary strings and
            changes Nil parsing semantics.
          </li>
          <li>
            A local newtype was rejected because it would force go-auth to own
            the New, Parse, String, JSON, and SQL surface.
          </li>
          <li>
            Replacing <code>uuid.UUID</code> in public signatures after v1
            would be a breaking API change with no alias or wrapper.
          </li>
        </ul>
        <p>
          See the{" "}
          <Link
            href="/docs/faq"
            className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
          >
            FAQ
          </Link>
          .
        </p>
        <Code
          lang="go"
          code={`import "github.com/google/uuid"

// Untrusted strings: parse first, then reject the unset sentinel.
id, err := uuid.Parse(input)
if err != nil {
    return err
}
if id == uuid.Nil {
    return errors.New("identifier is unset")
}
_ = id // uuid.UUID: comparable [16]byte identifier value`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Patch 1: Auth struct field comments name current accessors
        </h3>
        <p>
          Documentation-only: no runtime behavior change. The{" "}
          <code>goauth.Auth</code> struct comments were corrected so the{" "}
          <code>handler</code> field points at <code>Handler()</code> and the{" "}
          <code>magicLinkSvc</code> comment points at{" "}
          <code>MagicLinkService()</code> and notes the field is nil when magic
          links are disabled (the accessor then returns a fail-closed stub).
        </p>

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Patch 2: Session stub test drops an unreachable assertion
        </h3>
        <p>
          Test-only: no production behavior change.{" "}
          <code>TestAuth_AccessorsWiringAndFailClosed</code> dropped an
          unreachable <code>GetCurrentSession</code> 401 assertion: the
          missing-context guard answers 401 before the session stub is
          reached. The nil-service <code>Logout</code> and{" "}
          <code>ListSessions</code> assertions remain.
        </p>
        <Code
          lang="go"
          code={`// Retained assertions on the fail-closed SessionHandler:
sh := nilAuth.SessionHandler()
sh.Logout(w, r) // 500, CodeInvalidConfig

_, err := nilAuth.SessionService().ListSessions(ctx, uuid.New())
// CodeInvalidConfig from the unconfigured session stub`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Patch 3: autherr nil writers fail closed with 500
        </h3>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>(*autherr.Error).HTTPStatus()</code> on a nil receiver now
            returns <code>http.StatusInternalServerError</code> (500, previously
            200).
          </li>
          <li>
            <code>autherr.WriteJSON(w, nil)</code> now substitutes{" "}
            <code>autherr.New(autherr.CodeInternalError, &quot;internal server
            error&quot;, nil)</code>{" "}
            and writes a sanitized 500 response with code{" "}
            <code>CodeInternalError</code>, instead of a 200 with an empty
            body.
          </li>
        </ul>
        <p>
          Both nil writers fail closed instead of looking successful.
        </p>
        <Code
          lang="go"
          code={`var e *autherr.Error
status := e.HTTPStatus() // 500 (previously 200)

autherr.WriteJSON(w, nil)
// 500 with the sanitized envelope:
// {"code":"INTERNAL_ERROR","message":"internal server error"}`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Patch 4: Quickstart API README uses app.Handler()
        </h3>
        <p>
          Docs and example-only: no library behavior change.{" "}
          <code>examples/quickstart-api/README.md</code> now shows{" "}
          <code>app.Handler()</code> as a method call, matching the exported
          accessor instead of the removed field.
        </p>
        <Code
          lang="go"
          code={`// examples/quickstart-api/README.md
app.Handler() // method call; Handler is no longer a struct field`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Patch 5: Rate-limit window error message matches validation
        </h3>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>autherr.ErrRateLimitWindowInvalid</code> now reads{" "}
            <code>
              &quot;rate limit window and cleanup tick cannot be negative&quot;
            </code>{" "}
            (previously{" "}
            <code>&quot;must be greater than zero&quot;</code>).
          </li>
          <li>
            <code>Config.Validate()</code> rejects negative window or
            cleanup-tick values with that error.
          </li>
          <li>
            Zero values still select the defaults: 15m windows and a 5m cleanup
            tick, with IP maxima derived from the max values.
          </li>
        </ul>
        <p>Only zero selects defaults; negative values are rejected.</p>
        <Code
          lang="go"
          code={`cfg := config.DefaultConfig()
cfg.RateLimit.LoginWindow = 0             // selects default 15m
cfg.RateLimit.CleanupTick = 0             // selects default 5m
cfg.RateLimit.SignupWindow = -time.Second // rejected, not defaulted
if err := cfg.Validate(); errors.Is(err, autherr.ErrRateLimitWindowInvalid) {
    // "rate limit window and cleanup tick cannot be negative"
}`}
        />

        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Patch 6: Unconfigured SessionHandler logout and invalidation fail
          closed
        </h3>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>Auth.SessionHandler()</code> returns{" "}
            <code>handler.NewSessionHandler(nil, nil)</code> when{" "}
            <code>Auth</code> is unconfigured.
          </li>
          <li>
            <code>(*handler.SessionHandler).Logout</code> checks{" "}
            <code>h.sessionSvc == nil</code> first and fails closed with a 500{" "}
            <code>CodeInvalidConfig</code> response.
          </li>
          <li>
            <code>InvalidateAllSessions</code> checks{" "}
            <code>userID == uuid.Nil</code> first (returning{" "}
            <code>ErrSessionNotFound</code>) and then{" "}
            <code>h.sessionSvc == nil</code> (returning 500{" "}
            <code>CodeInvalidConfig</code>).
          </li>
        </ul>
        <p>
          A configured handler still clears the session and CSRF cookies and
          returns 200 when the request carries no session.
        </p>
        <Code
          lang="go"
          code={`// Auth.SessionHandler() on a nil or unconfigured Auth:
sh := app.SessionHandler() // handler.NewSessionHandler(nil, nil)
sh.Logout(w, r)            // 500 CodeInvalidConfig when sessionSvc is nil

// InvalidateAllSessions check order:
// 1. userID == uuid.Nil   -> ErrSessionNotFound
// 2. h.sessionSvc == nil  -> 500 CodeInvalidConfig
// Configured handler with no session: clears session + CSRF cookies, 200.`}
        />
      </Section>
      <Section title="Upgrading from v0.6.0">
        <ol className="list-decimal space-y-2 pl-5 text-zinc-400">
          <li>
            Bump the pins:{" "}
            <code>go get github.com/kaiizer777/go-auth@v0.7.0</code> plus the{" "}
            <code>db/gorm</code>, <code>db/mongo</code>, or{" "}
            <code>tests</code> submodule at <code>@v0.7.0</code>.
          </li>
          <li>
            Switch <code>Auth</code> fields to accessors: Replace{" "}
            <code>Auth</code> field reads with <code>Handler()</code>,{" "}
            <code>AuthService()</code>, <code>SessionService()</code>,{" "}
            <code>UserService()</code>, <code>AuditService()</code>,{" "}
            <code>PasskeyService()</code>, <code>MagicLinkService()</code>,{" "}
            <code>SessionHandler()</code>, <code>OAuthService()</code>, and{" "}
            <code>TOTPService()</code>. Treat <code>passkey.Service</code> as an
            interface (<code>passkey.NewService</code> returns{" "}
            <code>(Service, error)</code>) and add{" "}
            <code>RetryAfter(userID uuid.UUID) time.Duration</code> to custom{" "}
            <code>totp.Service</code> implementations.
          </li>
          <li>
            Nest configuration: Move flat fields into{" "}
            <code>Config.Password</code>, <code>Config.Session</code>,{" "}
            <code>Config.CSRF</code>, and <code>Config.RateLimit</code>, and
            provider fields into <code>ProviderConfig.Apple</code>,{" "}
            <code>ProviderConfig.Entra</code>, and{" "}
            <code>ProviderConfig.Facebook</code>.{" "}
            <code>MongoDBConfig.AllowNonTransactionalMongo</code> is removed.
          </li>
          <li>
            Flip secure-zero flags: <code>RequireEmailVerification</code>{" "}
            -&gt; <code>Password.DisableEmailVerification</code>,{" "}
            <code>SessionCookieSecure</code> -&gt;{" "}
            <code>Session.DisableSessionCookieSecure</code>,{" "}
            <code>SecurityHeaders.EnableHSTS</code> -&gt;{" "}
            <code>SecurityHeaders.DisableHSTS</code>,{" "}
            <code>SecurityHeaders.HSTSIncludeSubdomains</code> -&gt;{" "}
            <code>SecurityHeaders.DisableHSTSIncludeSubdomains</code>. Leave{" "}
            <code>false</code> to keep protection on; <code>true</code> opts
            out and <code>Validate()</code> warns for the email and cookie
            flags.
          </li>
          <li>
            Consolidate rate limiters: Replace root and handler limiter options
            with{" "}
            <code>{'goauth.WithRateLimiters(ratelimit.RateLimiters{...})'}</code>{" "}
            and <code>handler.WithRateLimiters(...)</code>, and use the six{" "}
            <code>With*RateLimiters</code> sub-handler options where needed.
            Custom limiters are caller-owned; <code>MagicLink</code> and{" "}
            <code>MagicLinkIP</code> are configurable through the struct.
          </li>
          <li>
            Replace raw session token lookup:{" "}
            <code>handler.RawSessionIDFromContext</code> is removed; use{" "}
            <code>handler.SessionIDFromContext(ctx) (uuid.UUID, bool)</code>,
            which returns the session record ID, not the raw token.
          </li>
          <li>
            Narrow stores to capabilities: Pass <code>db.CoreStore</code> to{" "}
            <code>goauth.NewWithStore</code> and read <code>Auth.Store()</code>{" "}
            as <code>db.CoreStore</code>; service constructors take their
            bundle (<code>db.AuditStore</code>, <code>db.CoreStore</code>,{" "}
            <code>db.TwoFactorStore</code>, <code>db.AccountStore</code>,{" "}
            <code>db.PasskeyStore</code>,{" "}
            <code>db.MagicLinkBackingStore</code>).{" "}
            <code>oauth.NewServiceWithRegistry</code> still takes{" "}
            <code>db.Store</code>. A nil store fails with{" "}
            <code>autherr.CodeInvalidConfig</code>; a non-nil store missing a
            required bundle fails boot with{" "}
            <code>autherr.CodeDatabaseError</code> (<code>db.AuditStore</code>{" "}
            and <code>db.AccountStore</code> are checked unconditionally;{" "}
            <code>db.PasskeyStore</code>, <code>db.Store</code> for OAuth,{" "}
            <code>db.TwoFactorStore</code>, and{" "}
            <code>db.MagicLinkBackingStore</code> are checked only when the
            feature is enabled or configured).
          </li>
          <li>
            Handle delete row counts: <code>SessionStore.Delete</code>,{" "}
            <code>SessionStore.DeleteByUserID</code>,{" "}
            <code>SessionStore.DeleteExpiredByUserID</code>,{" "}
            <code>VerificationTokenStore.DeleteByUserID</code>, and{" "}
            <code>PasswordResetTokenStore.DeleteByUserID</code> now return{" "}
            <code>(int64, error)</code>; the count is the affected row count.
          </li>
          <li>
            Update error handling: Use canonical{" "}
            <code>autherr.ErrSessionCookieNameInvalid</code>,{" "}
            <code>autherr.ErrSessionCookiePathInvalid</code>,{" "}
            <code>autherr.ErrSessionCookieDomainInvalid</code>, and{" "}
            <code>autherr.ErrSessionInvalid</code>; replace{" "}
            <code>autherr.WriteHTTP</code> with{" "}
            <code>autherr.WriteJSON</code>; expect{" "}
            <code>autherr.CodeInvalidConfig</code> for nil-store constructors
            (<code>totp.RewrapSecrets</code> keeps{" "}
            <code>autherr.CodeDatabaseError</code>).
          </li>
          <li>
            Keep <code>uuid.UUID</code> identifiers: Public identifiers remain{" "}
            <code>github.com/google/uuid</code> <code>uuid.UUID</code> v1.6.0.
            Reject <code>uuid.Nil</code> and parse untrusted strings with{" "}
            <code>uuid.Parse</code> then a <code>Nil</code> check; replacing{" "}
            <code>uuid.UUID</code> after v1 is a breaking change with no alias
            or wrapper.
          </li>
        </ol>
      </Section>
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
