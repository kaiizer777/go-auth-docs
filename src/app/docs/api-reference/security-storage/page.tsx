import Link from "next/link";
import {
  Callout,
  Code,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export default function SecurityStorageApiReferencePage() {
  return (
    <div>
      <PageHeader
        kicker="API Reference"
        title="Security & storage"
        lede="Double Submit Cookie CSRF middleware, sliding-window rate limiting, AEAD keyrings and Argon2id password policy, and multi-database storage adapters across csrf, ratelimit, crypto, db, and audit."
      />

      <Section title="csrf — Double Submit Cookie protection">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/csrf
          </code>
          . Enforces stateless Double Submit Cookie validation using 64-hex
          (32-byte) CSPRNG tokens.
        </p>

        <Code
          filename="csrf/csrf.go"
          code={`func Middleware(cfg *config.Config) func(http.Handler) http.Handler
func PreAuthMiddleware(cfg *config.Config) func(http.Handler) http.Handler
func GenerateToken() (string, error)
func ValidToken(s string) bool
func IssueCookie(w http.ResponseWriter, cfg *config.Config) (string, error)
func SetCookie(w http.ResponseWriter, token string, cfg *config.Config)
func ClearCookie(w http.ResponseWriter, cfg *config.Config)`}
        />

        <KeyTable
          rows={[
            [
              "Middleware(cfg)",
              "Post-auth CSRF middleware with Authorization: Bearer exemption (except ambiguous Bearer + session cookie with X-Auth-Type: bearer).",
            ],
            [
              "PreAuthMiddleware(cfg)",
              "Pre-auth CSRF middleware without Authorization: Bearer exemption; prevents unauthenticated routes from being bypassed with arbitrary Bearer headers.",
            ],
            [
              "GenerateToken() (string, error)",
              "Mints a 64-character hex CSRF token from crypto/rand.",
            ],
            [
              "ValidToken(s string) bool",
              "Reports whether s is a valid 64-character hex token.",
            ],
            [
              "IssueCookie(w, cfg) (string, error)",
              "Generates a fresh CSRF token, writes the cookie, and returns the token.",
            ],
            [
              "SetCookie(w, token, cfg)",
              "Writes an existing CSRF token to the configured cookie.",
            ],
            [
              "ClearCookie(w, cfg)",
              "Deletes the CSRF cookie immediately via MaxAge: -1.",
            ],
          ]}
        />

        <Callout variant="security" title="PreAuthMiddleware vs Middleware">
          <p>
            Pre-auth handlers (login, signup, password reset) never consume{" "}
            <code className="font-mono text-[12px]">Authorization</code>.
            Mounting{" "}
            <code className="font-mono text-[12px]">Middleware</code> on
            pre-auth routes would let any non-empty{" "}
            <code className="font-mono text-[12px]">Bearer</code> header skip
            CSRF checks, so pre-auth routes must use{" "}
            <code className="font-mono text-[12px]">PreAuthMiddleware</code>.
          </p>
        </Callout>
      </Section>

      <Section title="ratelimit — Sliding-window limiter">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/ratelimit
          </code>
          . Provides an in-memory, RWMutex-optimized sliding-window limiter with
          bounded entry capacity and background eviction.
        </p>

        <Code
          filename="ratelimit/ratelimit.go"
          code={`type RateLimiter interface {
    Allow(key string) bool
    Reset(key string)
    RetryAfter(key string) time.Duration
}

type Limiter struct { /* unexported fields */ }

func NewLimiter(duration time.Duration, max int) *Limiter
func (l *Limiter) Allow(key string) bool
func (l *Limiter) Reset(key string)
func (l *Limiter) RetryAfter(key string) time.Duration
func (l *Limiter) SetMaxEntries(max int)
func (l *Limiter) StartCleanup(tick time.Duration, done <-chan struct{})
func (l *Limiter) Close()

type ProxyHeader string
const (
    ProxyHeaderAuto          ProxyHeader = ""
    ProxyHeaderXForwardedFor ProxyHeader = "X-Forwarded-For"
    ProxyHeaderForwarded     ProxyHeader = "Forwarded"
)`}
        />

        <KeyTable
          rows={[
            [
              "RateLimiter",
              "The rate-limiting contract accepted by handler and root limiter options in 0.6.0; *Limiter implements it.",
            ],
            [
              "ProxyHeader",
              "Selects which forwarding header IPResolver trusts: auto (empty), X-Forwarded-For, or Forwarded.",
            ],
            [
              "NewLimiter(duration, max)",
              "Creates a sliding-window limiter (defaults: duration 1m if <= 0, max 1 if <= 0, maxEntries 100,000).",
            ],
            [
              "Allow(key) bool",
              "Evaluates whether key is within budget; blocked calls do not increment the window.",
            ],
            [
              "Reset(key)",
              "Clears recorded attempts for key.",
            ],
            [
              "RetryAfter(key) time.Duration",
              "Returns remaining wait duration until the oldest window entry expires.",
            ],
            [
              "SetMaxEntries(max)",
              "Overrides the in-memory key cap (falls back to 100,000 if <= 0).",
            ],
            [
              "StartCleanup(tick, done)",
              "Starts periodic background eviction until done or Close() is signaled.",
            ],
            [
              "Close()",
              "Idempotently stops the background cleanup goroutine.",
            ],
            [
              "Key(ip, account) / IPKey(ip) / AccountKey(account)",
              "Builds composite or scoped bucket keys for IP and account tiers.",
            ],
            [
              "TOTPIPKey(ip) / TOTPUserKey(userID)",
              "Builds scoped bucket keys for TOTP verification.",
            ],
            [
              "ProfileUserKey(userID) / DeleteUserKey(userID)",
              "Builds scoped bucket keys for profile updates (profile:user:<id>) and account deletion (delete:user:<id>).",
            ],
            [
              "ClientIP(r) string",
              "Legacy helper: extracts the remote IP from r.RemoteAddr, stripping port and IPv6 brackets. Prefer ratelimit.NewIPResolver(cfg.TrustedProxies).",
            ],
            [
              "WriteRateLimitError(w, retryAfter)",
              "Sets Retry-After and writes a 429 RATE_LIMIT_EXCEEDED JSON envelope.",
            ],
          ]}
        />
      </Section>

      <Section title="crypto — Keyrings, AEAD sealers & Argon2id">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/crypto
          </code>
          . Provides versioned AES-256-GCM keyrings, Argon2id password hashing,
          and common-password blocklist validation.
        </p>

        <Code
          filename="crypto/keyring.go"
          code={`var (
    ErrKeyringMissing   = autherr.New(autherr.CodeInvalidConfig, "token keyring is not configured", nil)
    ErrKeyringMalformed = autherr.New(autherr.CodeInvalidConfig, "token keyring is malformed", nil)
)

func ParseKeyring(spec string) (*Keyring, error)
func NewTokenSealer(ring *Keyring) *TokenSealer
func NewSecretSealer(ring *Keyring) *SecretSealer
func DefaultHashParams() HashParams
func HashPassword(password string, params HashParams) (string, error)
func HashPasswordBytes(pwdBytes []byte, params HashParams) (string, error)
func VerifyPassword(password, phcHash string) (bool, error)
func GenerateDummyHash(params HashParams) (string, error)
func ValidatePassword(password string, minLen, maxLen uint, extraBlocked ...string) error
func AddBlockedPasswords(passwords ...string)
func IsCommonPassword(password string) bool
func GenerateToken() (rawHex string, hash [32]byte, err error)
func HashToken(rawHex string) ([32]byte, error)`}
        />

        <KeyTable
          rows={[
            [
              "Keyring / ParseKeyring(spec)",
              "Parses `kid:base64key[,kid:base64key...]` into an immutable AES-256 key set; first key encrypts, all keys decrypt.",
            ],
            [
              "TokenSealer / NewTokenSealer(ring)",
              "AEAD sealer for OAuth access and refresh tokens keyed by Keyring.",
            ],
            [
              "SecretSealer / NewSecretSealer(ring)",
              "AEAD sealer for TOTP secrets keyed by Keyring.",
            ],
            [
              "HashParams / DefaultHashParams()",
              "Argon2id parameters; RFC 9106 §4 defaults: Memory 65536 KiB, Time 3, Parallelism 4, SaltLength 16, KeyLength 32.",
            ],
            [
              "HashParams in TOTP (0.6.0)",
              "crypto.HashParams is also the third argument of totp.NewServiceWithStore, where it drives backup-code hashing and dummy-hash verification.",
            ],
            [
              "HashPassword / HashPasswordBytes",
              "Hashes passwords with Argon2id into standard PHC-formatted strings and wipes temporary byte slices.",
            ],
            [
              "VerifyPassword(password, phcHash)",
              "Verifies a plaintext password against an Argon2id PHC-formatted hash in constant time.",
            ],
            [
              "GenerateDummyHash(params)",
              "Generates a valid Argon2id PHC string with a random 32-byte secret for anti-enumeration timing parity.",
            ],
            [
              "GenerateToken / HashToken",
              "GenerateToken() returns a 64-char hex token and its raw-byte SHA-256 digest; HashToken(rawHex) decodes and hashes a 64-char hex token.",
            ],
            [
              "ValidatePassword(password, minLen, maxLen, extraBlocked...)",
              "Enforces length bounds and checks against the built-in common-password blocklist plus extraBlocked entries.",
            ],
            [
              "AddBlockedPasswords / IsCommonPassword",
              "Extends the runtime blocklist or checks membership against common passwords.",
            ],
          ]}
        />

        <Callout variant="security" title="Keyring fmt.Formatter redaction">
          <p>
            <code className="font-mono text-[12px]">Keyring</code> and its
            internal <code className="font-mono text-[12px]">keyMaterial</code>{" "}
            implement <code className="font-mono text-[12px]">String()</code>,{" "}
            <code className="font-mono text-[12px]">GoString()</code>, and{" "}
            <code className="font-mono text-[12px]">Format()</code> so every{" "}
            <code className="font-mono text-[12px]">fmt</code> verb (including{" "}
            <code className="font-mono text-[12px]">%v</code>,{" "}
            <code className="font-mono text-[12px]">%#v</code>, and{" "}
            <code className="font-mono text-[12px]">%d</code>) outputs{" "}
            <code className="font-mono text-[12px]">[redacted]</code> instead of
            key bytes.
          </p>
        </Callout>
      </Section>

      <Section title="db — Store abstraction, adapters & backfill">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/db
          </code>
          ,{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/db/gorm
          </code>{" "}
          (package{" "}
          <code className="font-mono text-[13px] text-zinc-200">gormstore</code>
          ), or{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/db/mongo
          </code>{" "}
          (package{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            mongostore
          </code>
          ). Both{" "}
          <code className="font-mono text-[13px] text-zinc-200">db/gorm</code>{" "}
          and{" "}
          <code className="font-mono text-[13px] text-zinc-200">db/mongo</code>{" "}
          are standalone Go submodules installed separately via{" "}
          <code className="font-mono text-[13px] text-zinc-200">go get</code>.
        </p>

        <Code
          filename="db/store.go"
          code={`type Store interface {
    Users() UserStore
    Sessions() SessionStore
    VerificationTokens() VerificationTokenStore
    PasswordResetTokens() PasswordResetTokenStore
    OAuthAccounts() OAuthAccountStore
    TOTP() TOTPStore
    ClaimedEmails() ClaimedEmailStore
    AuditLogs() AuditLogStore
    WebAuthn() WebAuthnStore
    MagicLinkTokens() MagicLinkTokenStore

    Transaction(ctx context.Context, fn func(txStore Store) error) error
    Ping(ctx context.Context) error
    Close() error
}

// Adapters & operator utilities (standalone submodules)
// gormstore: func New(database *gorm.DB) (*GormStore, error)
// gormstore: func BackfillClaimedEmails(ctx context.Context, database *gorm.DB) (ClaimBackfillResult, error)
// mongostore: func New(client *mongo.Client, database *mongo.Database, allowNonTransactional bool) (*MongoStore, error)
// mongostore: func Connect(cfg config.Config) (*MongoStore, error)
// mongostore: func BackfillClaimedEmails(ctx context.Context, database *mongo.Database) error`}
        />

        <KeyTable
          rows={[
            [
              "UserStore",
              "User lifecycle: Create, GetByID, GetByIDExclusive, GetByEmail, Update (full replacement — callers set UpdatedAt, implementations persist as-is; mongo returns CodeUserNotFound on MatchedCount==0), UpdatePassword, IncrementCredentialVersion, SetEmailVerified, Delete. CredentialVersion is uint32.",
            ],
            [
              "SessionStore",
              "Session persistence: Create, GetByID, GetByIDHash, ListByUserID, UpdateLastActive, Delete, DeleteByIDHash, DeleteIfStale, DeleteIfStaleByIDHash, DeleteByUserID, DeleteExpired, DeleteExpiredByUserID.",
            ],
            [
              "VerificationTokenStore",
              "Email verification tokens: Create, GetByTokenHash, Delete, DeleteByUserID, DeleteExpired.",
            ],
            [
              "PasswordResetTokenStore",
              "Password reset tokens with atomic ConsumeToken(ctx, tokenHash, now) plus DeleteExpired.",
            ],
            [
              "OAuthAccountStore",
              "Composes OAuthLinkStore (provider links) and OAuthTokenGrantStore (CAS-guarded token persistence: SaveOAuthTokens, SaveOAuthTokensCAS, SaveOAuthTokensIfUnset, SaveOAuthAccess, ClearOAuthRefresh, SaveOAuthRefreshIfUnset, SaveOAuthAccessCAS).",
            ],
            [
              "TOTPStore",
              "Composes TOTPSecretStore (GetSecretByUserIDExclusive, persisting db.TOTPSecret in totp_secrets with secret_kid), TOTPBackupCodeStore (UpdateBackupCodesCAS), TOTPRewrapStore (ListSecretsForRewrap, UpdateSecretForRewrap), TOTPReplayStore, and TOTPChallengeStore (DeleteExpiredTwoFactorTokens).",
            ],
            [
              "db.TOTPSecret",
              "Persisted TOTP record (TableName() -> \"totp_secrets\") with fields ID, UserID, EncryptedSecret (json:\"-\"), BackupCodes (json:\"-\"), Enabled, CreatedAt, UpdatedAt; LogValue() redacts encrypted_secret and backup_codes as [REDACTED].",
            ],
            [
              "ClaimedEmailStore",
              "Cross-table email ownership serialization: Claim, Get, Release, ReleaseByUserID.",
            ],
            [
              "AuditLogStore",
              "Security audit log persistence: Create and List. List takes a required user ID and a bounded offset.",
            ],
            [
              "WebAuthnStore",
              "WebAuthn credentials and challenges: CreateCredential, GetCredentialByID, ListCredentialsByUserID, UpdateSignCount, DeleteCredential, CreateChallenge, ConsumeChallenge.",
            ],
            [
              "MagicLinkTokenStore",
              "Single-use magic link tokens: Create, ConsumeByHash, DeleteExpired, DeleteByHash, DeleteByUserID.",
            ],
            [
              "gormstore.GormStore / New(database)",
              "PostgreSQL 16+ / MySQL 8.0+ db.Store adapter over *gorm.DB; returns (*GormStore, error).",
            ],
            [
              "mongostore.MongoStore / New / Connect",
              "MongoDB 6.0+ db.Store adapter; returns (*MongoStore, error); set allowNonTransactional only for standalone dev instances.",
            ],
          ]}
        />

        <Callout variant="warning" title="BackfillClaimedEmails operator contract">
          <p>
            <code className="font-mono text-[12px]">
              gormstore.BackfillClaimedEmails(ctx, database)
            </code>{" "}
            (and{" "}
            <code className="font-mono text-[12px]">
              mongostore.BackfillClaimedEmails(ctx, database)
            </code>{" "}
            for MongoDB) is an explicit operator/embedder migration utility, never called at
            startup. It pages{" "}
            <code className="font-mono text-[12px]">users</code> and{" "}
            <code className="font-mono text-[12px]">oauth_accounts</code> in
            500-row transactions, returns{" "}
            <code className="font-mono text-[12px]">ClaimBackfillResult</code>{" "}
            (<code className="font-mono text-[12px]">Claims</code>,{" "}
            <code className="font-mono text-[12px]">Promoted</code>,{" "}
            <code className="font-mono text-[12px]">Skipped</code>), and aborts
            any conflicting page before writing while naming the conflicting
            addresses and account IDs.
          </p>
        </Callout>
      </Section>

      <Section title="audit — Security event log">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/audit
          </code>
          . The package has one non-test file,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            audit/service.go
          </code>
          . Every exported declaration appears once below with its source
          location.
        </p>
        <Code
          lang="go"
          code={`// audit/service.go:15-29
const (
	DefaultLimit      = 50              // :17
	MaxLimit          = 100             // :19
	MaxOffset         = MaxLimit * MaxLimit // :21, 10,000
	MaxEventTypeBytes = 128             // :24
	MaxIPAddressBytes = 64              // :26
	MaxUserAgentBytes = 512             // :28
)

// audit/service.go:32-42
type Service interface {
	Record(ctx context.Context, entry *db.AuditLog) error // :33
	// RecordTx validates and persists entry through store without logging.
	RecordTx(ctx context.Context, store db.AuditLogStore, entry *db.AuditLog) error // :37
	// LogRecorded emits the success log for a committed entry.
	LogRecorded(ctx context.Context, entry *db.AuditLog) // :40
	List(ctx context.Context, filter db.AuditLogFilter) ([]*db.AuditLog, error) // :41
}

// audit/service.go:49-54
func NewService(store db.Store) (Service, error)`}
        />
        <p>
          <strong className="text-zinc-200">Sentinel errors:</strong> the
          package exports none at v0.6.0. Failures surface as{" "}
          <code>autherr</code> codes instead:
        </p>
        <KeyTable
          rows={[
            ["VALIDATION_ERROR", "audit/service.go:69,86,91,94,97,130 · nil transactional store, nil entry or empty event_type, oversized event_type/IP/user agent, and a list filter with no user ID."],
            ["DATABASE_ERROR", "audit/service.go:51 · nil store; also propagated from store errors."],
          ]}
        />
        <p>
          Guide: <Link href="/docs/audit-logs">Audit logs</Link> · Error catalogue:{" "}
          <Link href="/docs/error-reference#audit-logs">Error Reference → Audit logs</Link>
        </p>
      </Section>
    </div>
  );
}
