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
    Signup(ctx context.Context, req db.SignupRequest) (*db.User, string, error)
    Login(ctx context.Context, req db.LoginRequest) (*db.User, error)
    Logout(ctx context.Context, sessionID string) error
    VerifyEmail(ctx context.Context, req db.VerifyEmailRequest) (*db.User, error)
    RequestPasswordReset(ctx context.Context, req db.PasswordResetRequest) (string, error)
    ResetPassword(ctx context.Context, req db.PasswordResetConfirmRequest) (*db.User, error)
}

func New(cfg config.Config, database *gorm.DB, hooks email.Hooks) (Service, error)
func NewWithStore(cfg config.Config, store db.Store, hooks email.Hooks) (Service, error)`}
        />

        <KeyTable
          rows={[
            [
              "New(cfg, database, hooks)",
              "Validates cfg and constructs an auth.Service backed by gormstore.New(database).",
            ],
            [
              "NewWithStore(cfg, store, hooks)",
              "Constructs an auth.Service on a custom db.Store with an Argon2id dummy hash for anti-enumeration parity.",
            ],
            [
              "Signup(ctx, req)",
              "Registers a user, hashes password with Argon2id, mints verification token, and dispatches email. Executes dummy parity on duplicate email.",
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
              "Mints a password reset token and dispatches reset email.",
            ],
            [
              "ResetPassword(ctx, req)",
              "Consumes the reset token, updates the password hash, and increments credential version.",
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

func NewService(gormDB *gorm.DB, cfg *config.Config) Service
func NewServiceWithStore(store db.Store, cfg *config.Config) Service`}
        />

        <KeyTable
          rows={[
            [
              "NewService(gormDB, cfg)",
              "Constructs a session.Service backed by GORM (panics if gormDB is nil).",
            ],
            [
              "NewServiceWithStore(store, cfg)",
              "Constructs a session.Service backed by db.Store (panics if store is nil).",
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

func NewServiceWithRegistry(store db.Store, sessionSvc session.Service, registry Registry, cfg *config.Config) Service
func NewServiceWithStore(store db.Store, sessionSvc session.Service, providers map[string]Provider, cfg *config.Config) Service
func NewRegistry() Registry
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
              "AuthCodeURLProvider",
              "Optional extension for per-login options (such as OIDC nonce) via AuthCodeURL(state, codeChallenge, opts...).",
            ],
            [
              "Registry / NewRegistry()",
              "Thread-safe provider registry exposing Register(provider), Get(providerID), and List().",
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
    Enroll(ctx context.Context, userID string) (*EnrollmentResponse, error)
    ConfirmEnrollment(ctx context.Context, userID, code string) ([]string, error)
    CreateChallengeToken(ctx context.Context, userID string) (string, error)
    ValidateChallengeToken(ctx context.Context, rawToken string) (*db.TwoFactorToken, error)
    RecordTokenAttempt(ctx context.Context, rawToken string) (int, error)
    VerifyCode(ctx context.Context, userID, code, clientIP string) error
    VerifyBackupCode(ctx context.Context, userID, backupCode, clientIP string) error
    ConsumeChallengeToken(ctx context.Context, rawToken string) (*db.User, error)
    DisableTOTP(ctx context.Context, userID, password, code string) error
    Status(ctx context.Context, userID string) (bool, error)

    // UUID-friendly helpers
    IsTotpEnabled(ctx context.Context, userID uuid.UUID) (bool, error)
    EnrollTotp(ctx context.Context, userID uuid.UUID) (*EnrollmentResponse, error)
    VerifyTotp(ctx context.Context, userID uuid.UUID, code string) error
    GenerateTwoFactorToken(ctx context.Context, userID uuid.UUID) (string, error)
    ValidateTwoFactorToken(ctx context.Context, rawToken string) (uuid.UUID, error)
    ConsumeTwoFactorToken(ctx context.Context, rawToken string) error
    DisableTotp(ctx context.Context, userID uuid.UUID, password, code string) error
}

func NewServiceWithStore(store db.Store, cfg config.TOTPConfig, limiter Limiter, logger *slog.Logger) Service`}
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
              "HashBackupCodes(codes) ([]byte, error)",
              "Hashes recovery codes into JSON for storage.",
            ],
            [
              "VerifyAndConsumeBackupCode(storedJSON, code) ([]byte, bool, error)",
              "Verifies a recovery code against stored hashes and returns the updated JSON slice.",
            ],
            [
              "RewrapSecrets(ctx, store, cfg, logger) (int, error)",
              "Idempotent, CAS-guarded batch sweep that re-encrypts TOTP secrets not sealed under the active key ID.",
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
              "Hooks",
              "Simple hook callbacks (SendVerificationEmail, SendPasswordResetEmail) consumed by auth.New / auth.NewWithStore.",
            ],
            [
              "Dispatcher",
              "Interface with DispatchVerification(ctx, payload), DispatchPasswordReset(ctx, payload), and Shutdown(ctx).",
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
              "Builds <baseURL>/auth/verify/email?token=<escaped>.",
            ],
            [
              "BuildResetURL(baseURL, token)",
              "Builds <baseURL>/auth/password/reset?token=<escaped>.",
            ],
          ]}
        />
      </Section>
    </div>
  );
}
