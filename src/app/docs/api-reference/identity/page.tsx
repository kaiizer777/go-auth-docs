import Link from "next/link";
import {
  Callout,
  Code,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export default function IdentityApiReferencePage() {
  return (
    <div>
      <PageHeader
        kicker="API Reference"
        title="Identity & auth"
        lede="Core authentication, session transport, OAuth/OIDC linking, TOTP two-factor authentication, and email dispatch across auth, session, oauth, totp, email, passkey, magiclink, and user."
      />

      <Section title="auth — Core authentication">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/auth
          </code>
          . Handles credential signup, timing-equalized login, email
          verification, and password resets.
        </p>

        <Code
          filename="auth/service.go"
          code={`type Service interface {
    Signup(ctx context.Context, req auth.SignupRequest) (*db.UserView, error)
    Login(ctx context.Context, req auth.LoginRequest) (*db.UserView, error)
    Logout(ctx context.Context, sessionID string) error
    VerifyEmail(ctx context.Context, req auth.VerifyEmailRequest) (*db.UserView, error)
    RequestPasswordReset(ctx context.Context, req auth.PasswordResetRequest) error
    ResetPassword(ctx context.Context, req auth.PasswordResetConfirmRequest) (*db.UserView, error)
}

type EmailDispatcher interface {
    DispatchVerification(ctx context.Context, payload email.VerificationEmailPayload) error
    DispatchPasswordReset(ctx context.Context, payload email.PasswordResetEmailPayload) error
}

func NewWithStore(cfg config.Config, store db.CoreStore, dispatcher EmailDispatcher) (Service, error)`}
        />

        <KeyTable
          rows={[
            [
              "NewWithStore(cfg, store, dispatcher)",
              "Validates cfg via ValidateForExternalStore() and constructs an auth.Service on a db.CoreStore with an Argon2id dummy hash and EmailDispatcher. A nil store returns autherr.CodeInvalidConfig.",
            ],
            [
              "Signup(ctx, req)",
              "Registers a user, hashes password with Argon2id, and dispatches verification exclusively via the configured email dispatcher — no token is returned to the caller. Executes dummy parity on duplicate email.",
            ],
            [
              "Login(ctx, req)",
              "Verifies email/password with constant-time dummy hash fallback on unknown accounts.",
            ],
            [
              "Logout(ctx, sessionID)",
              "Invalidates the given session ID.",
            ],
            [
              "VerifyEmail(ctx, req)",
              "Consumes the verification token and marks the user's email verified.",
            ],
            [
              "RequestPasswordReset(ctx, req)",
              "Delivers the reset link exclusively via the configured email dispatcher and returns only an error — no token is returned to the caller.",
            ],
            [
              "ResetPassword(ctx, req)",
              "Consumes the reset token, updates the password hash, and increments credential version.",
            ],
            [
              "*db.UserView projection",
              "Signup, Login, VerifyEmail, and ResetPassword return *db.UserView (ID, Email, CredentialVersion uint32, EmailVerified, CreatedAt, UpdatedAt via User.View()) — PasswordHash never leaves the store. Persistence models live in db/gorm; request/response DTOs live in auth and handler.",
            ],
          ]}
        />

        <Callout variant="note" title="uuid.UUID is the committed v1 identifier type">
          <p>The v1 identifier contract:</p>
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <code className="font-mono text-[12px]">
                github.com/google/uuid
              </code>{" "}
              (
              <code className="font-mono text-[12px]">uuid.UUID</code>, v1.6.0
              across all modules) is intentionally retained as the public
              identifier type for v1.
            </li>
            <li>
              <code className="font-mono text-[12px]">uuid.Nil</code> is the
              unset sentinel.
            </li>
            <li>
              Plain <code className="font-mono text-[12px]">string</code> and a
              local newtype were evaluated and rejected.
            </li>
            <li>
              Replacing{" "}
              <code className="font-mono text-[12px]">uuid.UUID</code> after v1
              would be a breaking API change with no alias or wrapper.
            </li>
          </ul>
        </Callout>
      </Section>

      <Section title="session — Sessions, cookies & bearer">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/session
          </code>
          . Issues 128-bit (32-hex) raw session IDs and stores only their SHA-256
          digest.
        </p>

        <Code
          filename="session/session.go"
          code={`type Service interface {
    CreateSession(ctx context.Context, userID uuid.UUID, credentialVersion int, sessionType db.SessionType, ip, userAgent string) (*Session, string, error)
    GetSession(ctx context.Context, rawID string) (*Session, error)
    InvalidateSession(ctx context.Context, rawID string) error
    InvalidateAllUserSessions(ctx context.Context, userID uuid.UUID) error
    RotateSession(ctx context.Context, oldRawID string, ip, userAgent string) (*Session, string, error)
    ListSessions(ctx context.Context, userID uuid.UUID) ([]*Session, error)
    PurgeExpired(ctx context.Context) (int64, error)
}

func NewServiceWithStore(store db.CoreStore, cfg *config.Config) (Service, error)`}
        />

        <KeyTable
          rows={[
            [
              "NewServiceWithStore(store, cfg)",
              "Constructs a session.Service backed by db.CoreStore; a nil store returns autherr.CodeInvalidConfig.",
            ],
            [
              "SetSessionCookie(w, rawID, cfg)",
              "Writes the session cookie with MaxAge set to Session.AbsoluteMaxAge.",
            ],
            [
              "SetSessionCookieWithExpiry(w, rawID, expiresAt, cfg)",
              "Writes the session cookie with MaxAge and Expires matching expiresAt.",
            ],
            [
              "ClearSessionCookie(w, cfg)",
              "Clears the session cookie immediately using MaxAge: -1.",
            ],
            [
              "ReadSessionCookie(r, cfg) (string, error)",
              "Extracts and validates the 32-hex raw session ID from the configured cookie.",
            ],
            [
              "ReadBearerToken(r) (string, error)",
              "Extracts and validates the 32-hex raw session ID from Authorization: Bearer <id>.",
            ],
          ]}
        />

        <Callout variant="security" title="Hardcoded HttpOnly cookies">
          <p>
            <code className="font-mono text-[12px]">SetSessionCookie</code>,{" "}
            <code className="font-mono text-[12px]">
              SetSessionCookieWithExpiry
            </code>
            , and{" "}
            <code className="font-mono text-[12px]">ClearSessionCookie</code>{" "}
            hardcode{" "}
            <code className="font-mono text-[12px]">HttpOnly: true</code> —
            callers cannot opt out, ensuring session tokens are never readable by
            JavaScript.
          </p>
        </Callout>
      </Section>

      <Section title="oauth — Providers, registry, PKCE & OIDC">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/oauth
          </code>
          . Manages PKCE authorization flows, OIDC ID-token verification via
          JWKS, encrypted provider token storage, and account linking.
        </p>

        <Code
          filename="oauth/service.go"
          code={`type Service interface {
    InitiateFlow(w http.ResponseWriter, r *http.Request, providerID string) (string, error)
    HandleCallback(ctx context.Context, w http.ResponseWriter, r *http.Request, providerID, code, state string, sessType db.SessionType) (*session.Session, string, string, error)
    LinkedAccountToken(ctx context.Context, userID uuid.UUID, providerID string) (*OAuthToken, error)
}

func NewServiceWithRegistry(store db.Store, sessionSvc session.Service, registry Registry, cfg *config.Config) (Service, error)
// unexported helper: func initService(store db.OAuthStore, cfg *config.Config) (*config.Config, *crypto.TokenSealer, error)
func NewRegistry() *ProviderRegistry
func NewProvider(id string, cfg config.ProviderConfig, oCfg ...*config.OAuthConfig) (Provider, error)
func GeneratePKCE() (*PKCEChallenge, error)
func RetryAfterFromError(err error) (int, bool)`}
        />

        <KeyTable
          rows={[
            [
              "NewServiceWithRegistry(store db.Store, ...)",
              "Constructor still takes the full db.Store.",
            ],
            [
              "Provider",
              "Core adapter contract: ID(), AuthURL(state, codeChallenge), ExchangeCode(ctx, code, codeVerifier), FetchUserInfo(ctx, tokens).",
            ],
            [
              "OAuthUser / OAuthToken",
              "Normalized user profile returned by Provider.FetchUserInfo(ctx, tokens) and token grant returned by LinkedAccountToken.",
            ],
            [
              "AuthCodeURLProvider",
              "Optional extension for per-login options (such as OIDC nonce) via AuthCodeURL(state, codeChallenge, opts...).",
            ],
            [
              "ProviderRegistry / NewRegistry()",
              "Thread-safe *ProviderRegistry implementing Registry with Register(provider), Get(providerID), and List().",
            ],
            [
              "SupportedProviders",
              "Snapshot map of canonical built-in slugs (google, github, microsoft, apple, facebook, discord, x).",
            ],
            [
              "NewProvider(id, cfg, oCfg...)",
              "Instantiates a built-in OAuth/OIDC provider adapter from config.ProviderConfig.",
            ],
            [
              "PKCEChallenge / GeneratePKCE()",
              "Generates a 32-byte CSPRNG Verifier and S256 Challenge (Method strictly \"S256\").",
            ],
            [
              "JWKSManager / JWKSKeyRetriever",
              "Caches provider RSA public keys with singleflight deduplication, negative kid caching, and rollover refresh.",
            ],
            [
              "RateLimitError / RetryAfterFromError",
              "Wraps upstream 429 responses and extracts RetryAfter seconds.",
            ],
          ]}
        />

        <p>
          Only the unexported{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            initService
          </code>{" "}
          helper takes{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            db.OAuthStore
          </code>{" "}
          (oauth/service.go:117,133). A nil store returns{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.CodeInvalidConfig
          </code>
          .
        </p>

        <Callout variant="security" title="Refresh tokens never leave the library">
          <p>
            <code className="font-mono text-[12px]">LinkedAccountToken</code>{" "}
            renews expired provider access tokens on demand using{" "}
            <code className="font-mono text-[12px]">singleflight</code> and
            CAS-guarded storage updates, and returns only{" "}
            <code className="font-mono text-[12px]">AccessToken</code>,{" "}
            <code className="font-mono text-[12px]">TokenType</code>, and{" "}
            <code className="font-mono text-[12px]">ExpiresAt</code> — the
            encrypted refresh token is never exposed to callers.
          </p>
        </Callout>
      </Section>

      <Section title="totp — Two-factor authentication">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/totp
          </code>
          . Implements RFC 6238 TOTP enrollment, replay-protected code
          verification, single-use backup codes, and key-rotation sweeps.
        </p>

        <Code
          filename="totp/service.go"
          code={`type Service interface {
    Enroll(ctx context.Context, userID uuid.UUID) (*EnrollmentResponse, error)
    ConfirmEnrollment(ctx context.Context, userID uuid.UUID, code string) ([]string, error)
    CreateChallengeToken(ctx context.Context, userID uuid.UUID) (string, error)
    ValidateChallengeToken(ctx context.Context, rawToken string) (*db.TwoFactorToken, error)
    RecordTokenAttempt(ctx context.Context, rawToken string) (int, error)
    VerifyCode(ctx context.Context, userID uuid.UUID, code, clientIP string) error
    VerifyBackupCode(ctx context.Context, userID uuid.UUID, backupCode, clientIP string) error
    ConsumeChallengeToken(ctx context.Context, rawToken string) (*db.UserView, error)
    DisableTOTP(ctx context.Context, userID uuid.UUID, password, code string) error
    Status(ctx context.Context, userID uuid.UUID) (bool, error)
    RetryAfter(userID uuid.UUID) time.Duration
}

func NewServiceWithStore(
    store db.TwoFactorStore,
    cfg config.TOTPConfig,
    hashParams crypto.HashParams,
    limiter Limiter,
    logger *slog.Logger,
) (Service, error)`}
        />

        <KeyTable
          rows={[
            [
              "EnrollmentResponse",
              "Provisioning payload containing Secret, OTPURI, QRCode, and optional BackupCodes.",
            ],
            [
              "GenerateBackupCodes() ([]string, error)",
              "Mints a fresh set of single-use recovery codes.",
            ],
            [
              "Backup-code hashing (0.6.0)",
              "Hashing and verification are internal to the Service built by NewServiceWithStore using hashParams; the exported HashBackupCodes and VerifyAndConsumeBackupCode helpers were removed.",
            ],
            [
              "Invalid hashParams",
              "NewServiceWithStore validates the Argon2id parameters at construction and returns CodeInvalidConfig when they are invalid.",
            ],
            [
              "NewServiceWithStore nil store",
              "Returns autherr.CodeInvalidConfig when store is nil. RewrapSecrets keeps autherr.CodeDatabaseError for a nil store (totp/rewrap.go:44).",
            ],
            [
              "RewrapSecrets(ctx, store, cfg, logger) (int, error)",
              "Idempotent, CAS-guarded batch sweep over totp.RewrapStore that re-encrypts TOTP secrets not sealed under the active key ID. Aborts on any non-envelope row; such users must re-enrol in TOTP.",
            ],
          ]}
        />

        <Callout variant="warning" title="RewrapSecrets fleet-compatibility contract">
          <p>
            Run{" "}
            <code className="font-mono text-[12px]">RewrapSecrets</code> only
            after every running binary in the fleet can read the new envelope
            format. Rolling back to an older binary after a partial sweep locks
            out users whose secrets were already re-wrapped, which is why the
            sweep is an explicit operator call and never a startup hook.
          </p>
        </Callout>
      </Section>

      <Section title="email — Hooks & async dispatcher">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/email
          </code>
          . Decouples verification and password-reset delivery behind bounded
          goroutine dispatch with panic recovery and graceful shutdown.
        </p>

        <KeyTable
          rows={[
            [
              "DispatcherConfig",
              "Settings struct for NewAsyncDispatcher: BaseURL, EmailDispatchTimeout, DisableAsyncEmailDispatch, SendVerificationEmail, and SendPasswordResetEmail.",
            ],
            [
              "Dispatcher",
              "Interface with DispatchVerification(ctx, payload) error, DispatchPasswordReset(ctx, payload) error, and Shutdown(ctx) error.",
            ],
            [
              "Hooks",
              "Simple callback struct with SendVerificationEmail and SendPasswordResetEmail (SimpleSendVerificationEmailFunc / SimpleSendPasswordResetEmailFunc).",
            ],
            [
              "AsyncDispatcher",
              "Bounded (128 concurrent) dispatcher implementing Dispatcher; supports sync fallback via DisableAsyncEmailDispatch.",
            ],
            [
              "NewAsyncDispatcher(opts, logger)",
              "Constructs *AsyncDispatcher from DispatcherConfig and *slog.Logger.",
            ],
            [
              "VerificationEmailPayload",
              "Contains UserID, To, Token, URL, and ExpiresAt.",
            ],
            [
              "PasswordResetEmailPayload",
              "Contains UserID, To, Token, URL, and ExpiresAt.",
            ],
            [
              "BuildVerificationURL(baseURL, token)",
              "Builds <baseURL>/auth/verify/email#token=<fragment> for /auth/email-link.js.",
            ],
            [
              "BuildResetURL(baseURL, token)",
              "Builds <baseURL>/auth/password/reset#token=<fragment> for /auth/email-link.js.",
            ],
          ]}
        />
      </Section>

      <Section title="passkey — WebAuthn ceremonies & credentials">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/passkey
          </code>
          . The package is a single non-test file,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            passkey/service.go
          </code>
          , built on{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            github.com/go-webauthn/webauthn
          </code>
          . Every exported declaration appears once below with its source
          location.
        </p>
        <Code
          lang="go"
          filename="passkey/service.go"
          code={`// passkey/service.go:28-35
type Service interface {
	BeginRegistration(ctx context.Context, userID uuid.UUID) (*protocol.CredentialCreation, error)
	FinishRegistration(ctx context.Context, userID uuid.UUID, name string, r *http.Request) (*db.WebAuthnCredential, error)
	BeginLogin(ctx context.Context, email string) (*protocol.CredentialAssertion, error)
	FinishLogin(ctx context.Context, r *http.Request) (*db.User, error)
	ListCredentials(ctx context.Context, userID uuid.UUID) ([]*db.WebAuthnCredential, error)
	DeleteCredential(ctx context.Context, userID, credID uuid.UUID, r *http.Request) error
}

// SetIPResolver is on the unexported *service concrete type (passkey/service.go:50-52).
func (s *service) SetIPResolver(r *ratelimit.IPResolver)

// passkey/service.go:55-61
func NewService(
	cfg config.WebAuthnConfig,
	store db.PasskeyStore,
	hookDispatcher *hooks.Dispatcher,
	hookCfg *hooks.Hooks,
	auditSvc audit.Service,
) (Service, error)`}
        />
        <KeyTable
          rows={[
            [
              "Service",
              "Interface for WebAuthn ceremonies and credential management.",
            ],
            [
              "SetIPResolver",
              "Method on the unexported *service struct supplying the resolver for the IP recorded in passkey audit events and hook payloads.",
            ],
            [
              "NewService",
              "Validates the store with nilcheck.IsNil (a nil store returns autherr.CodeInvalidConfig) and cfg.Validate(), builds the go-webauthn relying party, and returns the service.",
            ],
            [
              "BeginRegistration",
              "Creates credential-creation options for userID, excluding credentials the user already registered.",
            ],
            [
              "FinishRegistration",
              "Parses and verifies the attestation, consumes the registration challenge, persists the credential, and fires audit and hooks.",
            ],
            [
              "BeginLogin",
              "Starts a discoverable login ceremony; the email argument is accepted but ignored.",
            ],
            [
              "FinishLogin",
              "Verifies the assertion, applies sign-count and clone rules, and returns the authenticated db.User.",
            ],
            [
              "ListCredentials",
              "Returns every stored credential for userID.",
            ],
            [
              "DeleteCredential",
              "Deletes a credential by its stored row UUID and fires audit and hooks.",
            ],
          ]}
        />
        <p>
          The concrete{" "}
          <code className="font-mono text-[13px] text-zinc-200">*service</code>{" "}
          is unexported and holds the{" "}
          <code className="font-mono text-[13px] text-zinc-200">webauthn</code>{" "}
          instance, config, hook dispatcher, audit service, and optional IP
          resolver; a nil resolver falls back to{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            r.RemoteAddr
          </code>
          .
        </p>
        <p>
          <strong className="text-zinc-200">Sentinel errors:</strong> the
          package exports none at v0.7.0. Failures surface as{" "}
          <code className="font-mono text-[13px] text-zinc-200">autherr</code>{" "}
          values, and store errors pass through unchanged
          (passkey/service.go:89,93,150,154,183,258,285,316-317).
        </p>
        <KeyTable
          rows={[
            ["INVALID_CONFIG", "passkey/service.go:63 · nil store."],
            ["INTERNAL_ERROR", "passkey/service.go:67,108,147,229"],
            ["VALIDATION_ERROR", "passkey/service.go:85,127,131,216,314"],
            ["INVALID_TOKEN", "passkey/service.go:140,143,225"],
            ["INVALID_CREDENTIALS", "passkey/service.go:160,255,267,281"],
          ]}
        />
        <p>
          Guide: <Link href="/docs/passkeys">Passkeys / WebAuthn</Link> · Error catalogue:{" "}
          <Link href="/docs/error-reference#passkeys-webauthn">Error Reference → Passkeys / WebAuthn</Link>
        </p>
      </Section>

      <Section title="magiclink — Passwordless email links">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/magiclink
          </code>
          . The package is a single non-test file,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            magiclink/service.go
          </code>
          . Every exported declaration appears once below with its source
          location.
        </p>
        <Code
          lang="go"
          filename="magiclink/service.go"
          code={`// magiclink/service.go:25-28
type Service interface {
	Request(ctx context.Context, emailAddr, ip, userAgent string) error
	Verify(ctx context.Context, rawToken string, sessionType db.SessionType, ip, userAgent string) (*VerifyResult, error)
}

// magiclink/service.go:31-37
type VerifyResult struct {
	User            *db.UserView
	Session         *session.Session
	RawSessionToken string
	RequiresTOTP    bool
	ChallengeToken  string
}

// magiclink/service.go:40-49
type Dependencies struct {
	Config          *config.Config
	Store           db.MagicLinkBackingStore
	MagicLinkStore  db.MagicLinkTokenStore
	SessionSvc      session.Service
	EmailDispatcher email.Dispatcher
	TOTPSvc         totp.Service
	HookDispatcher  *hooks.Dispatcher
	AuditSvc        audit.Service
}

// magiclink/service.go:63
func NewService(deps Dependencies) (Service, error)`}
        />
        <KeyTable
          rows={[
            [
              "Service",
              "Passwordless contract. Request mints and emails a link (implemented at service.go:91); Verify redeems it (implemented at service.go:165).",
            ],
            [
              "VerifyResult",
              "Outcome of Verify. User and Session are set on the session path; RequiresTOTP and ChallengeToken are set instead when 2FA is pending; RawSessionToken lets the handler set the cookie.",
            ],
            [
              "Dependencies",
              "Collaborators injected into NewService. Config, Store, MagicLinkStore, SessionSvc, and EmailDispatcher are required; TOTPSvc, HookDispatcher, and AuditSvc are optional.",
            ],
            [
              "NewService",
              "Validates required dependencies with nilcheck.IsNil and returns (Service, error). Fails fast instead of returning a half-wired service.",
            ],
          ]}
        />
        <p>
          <code className="font-mono text-[13px] text-zinc-200">NewService</code>{" "}
          validates required dependencies:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            nil{" "}
            <code className="font-mono text-[13px] text-zinc-200">Config</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Store</code>{" "}
            (
            <code className="font-mono text-[13px] text-zinc-200">
              db.MagicLinkBackingStore
            </code>
            ), or{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              MagicLinkStore
            </code>{" "}
            return{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              autherr.CodeInvalidConfig
            </code>
            .
          </li>
          <li>
            nil{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              SessionSvc
            </code>{" "}
            or{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              EmailDispatcher
            </code>{" "}
            return{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              autherr.CodeInternalError
            </code>
            .
          </li>
        </ul>
        <p>
          <strong className="text-zinc-200">Sentinel errors:</strong> the{" "}
          <code className="font-mono text-[13px] text-zinc-200">magiclink</code>{" "}
          package exports none at v0.7.0. Failures surface as{" "}
          <code className="font-mono text-[13px] text-zinc-200">autherr</code>{" "}
          values instead:
        </p>
        <KeyTable
          rows={[
            [
              "MAGIC_LINK_NOT_ENABLED",
              "magiclink/service.go:93,166-167 — the feature is disabled in config.",
            ],
            [
              "INVALID_EMAIL",
              "magiclink/service.go:98 — the address is empty after normalization.",
            ],
            [
              "INTERNAL_ERROR",
              "magiclink/service.go:113 — token generation failed.",
            ],
            [
              "MAGIC_LINK_TOKEN_INVALID",
              "magiclink/service.go:174,185 — malformed, expired, replayed, or address-changed token.",
            ],
            [
              "DATABASE_ERROR",
              "magiclink/service.go:188,281 — token consumption or mailbox-proof store failure.",
            ],
            [
              "EMAIL_ALREADY_EXISTS / ErrEmailClaimed",
              "magiclink/service.go:270-271 — another account already proved the mailbox claim.",
            ],
            [
              "INVALID_TOKEN / TOKEN_EXPIRED",
              "magiclink/service.go:277-280 — preserved unchanged from the mailbox proof.",
            ],
          ]}
        />
        <p>Construction adds its own codes:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              INVALID_CONFIG
            </code>{" "}
            for a nil config, store, or magic-link store (65,68,71).
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              INTERNAL_ERROR
            </code>{" "}
            for a nil session service or email dispatcher (74,77).
          </li>
        </ul>
        <p>
          Guide: <Link href="/docs/magic-links">Magic links</Link> · Error catalogue:{" "}
          <Link href="/docs/error-reference#magic-link">Error Reference → Magic link</Link>
        </p>
      </Section>

      <Section title="user — Profile & account lifecycle">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/user
          </code>
          . The package has one non-test file,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            user/service.go
          </code>
          . Every exported declaration appears once below with its source
          location.
        </p>
        <Code
          lang="go"
          code={`// user/service.go:18-20
type UpdateProfileRequest struct {
	Email *string \`json:"email,omitempty"\`
}

// user/service.go:23-27
type Service interface {
	GetProfile(ctx context.Context, userID uuid.UUID) (*db.UserView, error) // :24
	UpdateProfile(ctx context.Context, userID uuid.UUID, req UpdateProfileRequest, clientIP string, userAgent string) (*db.UserView, error) // :25
	DeleteAccount(ctx context.Context, userID uuid.UUID, clientIP string, userAgent string) error // :26
}

// user/service.go:37-47
func NewService(store db.AccountStore, auditSvc audit.Service, hookDispatcher *hooks.Dispatcher, h hooks.Hooks) (Service, error)`}
        />
        <p>
          <strong className="text-zinc-200">Sentinel errors:</strong> the
          package exports none at v0.7.0. Failures surface as{" "}
          <code className="font-mono text-[13px] text-zinc-200">autherr</code>{" "}
          codes instead:
        </p>
        <KeyTable
          rows={[
            ["VALIDATION_ERROR", "user/service.go:51,65,167 · nil user ID on get, update, or delete."],
            ["INVALID_EMAIL", "user/service.go:69-71 · db.ValidateClaimableEmail rejects a malformed or unclaimable address before any transaction work."],
            ["EMAIL_ALREADY_EXISTS", "user/service.go:89 · the claimed-email path returns autherr.ErrEmailClaimed when the new address belongs to another account."],
            ["USER_NOT_FOUND / NOT_FOUND", "user/service.go:53-55,79 · propagated from the store lookup."],
            ["INTERNAL_ERROR", "user/service.go:153 · nil audit service inside the transaction."],
            ["INVALID_CONFIG", "user/service.go:39 · nil store returns CodeInvalidConfig; store errors propagate unchanged."],
          ]}
        />
        <p>
          Guide: <Link href="/docs/user-management">User management</Link> · Error catalogue:{" "}
          <Link href="/docs/error-reference#user-management">Error Reference → User management</Link>
        </p>
      </Section>
    </div>
  );
}
