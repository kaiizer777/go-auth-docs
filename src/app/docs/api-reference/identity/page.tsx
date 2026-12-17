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
        lede="Core authentication, session transport, OAuth/OIDC linking, TOTP two-factor authentication, and email dispatch across auth, session, oauth, totp, and email."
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

func NewWithStore(cfg config.Config, store db.Store, dispatcher EmailDispatcher) (Service, error)`}
        />

        <KeyTable
          rows={[
            [
              "NewWithStore(cfg, store, dispatcher)",
              "Validates cfg via ValidateForExternalStore() and constructs an auth.Service on a db.Store with an Argon2id dummy hash and EmailDispatcher.",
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

func NewServiceWithStore(store db.Store, cfg *config.Config) (Service, error)`}
        />

        <KeyTable
          rows={[
            [
              "NewServiceWithStore(store, cfg)",
              "Constructs a session.Service backed by db.Store (returns an error if store is nil).",
            ],
            [
              "SetSessionCookie(w, rawID, cfg)",
              "Writes the session cookie with MaxAge set to SessionAbsoluteMaxAge.",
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
func NewRegistry() *ProviderRegistry
func NewProvider(id string, cfg config.ProviderConfig, oCfg ...*config.OAuthConfig) (Provider, error)
func GeneratePKCE() (*PKCEChallenge, error)
func RetryAfterFromError(err error) (int, bool)`}
        />

        <KeyTable
          rows={[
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
}

func NewServiceWithStore(
    store db.Store,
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
    </div>
  );
}
