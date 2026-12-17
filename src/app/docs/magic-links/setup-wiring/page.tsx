import type { Metadata } from "next";
import { Callout, Code, KeyTable, PageHeader, Section } from "@/components";

export const metadata: Metadata = {
  title: "Magic links · Setup & Wiring — go-auth",
  description:
    "Wire the magiclink service in go-auth 0.6.0: package surface, handler and root options, domain types, configuration, service construction, and email delivery.",
};

export default function MagicLinksSetupWiring() {
  return (
    <div>
      <PageHeader
        kicker="Guides · Magic links"
        title="Setup & Wiring"
        lede="Construct and mount the magiclink service: exported surface, handler and root options, domain types, configuration, service dependencies, and email delivery."
      />

      <Section title="API surface (magiclink, full reference)">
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
	Store           db.Store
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
          <strong className="text-zinc-200">Sentinel errors:</strong> the{" "}
          <code className="font-mono text-[13px] text-zinc-200">magiclink</code>{" "}
          package exports none at v0.6.0. Failures surface as{" "}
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
        <p>
          Construction adds its own codes:{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            INVALID_CONFIG
          </code>{" "}
          for a nil config (65),{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            DATABASE_ERROR
          </code>{" "}
          for a nil store or magic-link store (68,71), and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            INTERNAL_ERROR
          </code>{" "}
          for a nil session service or email dispatcher (74,77).
        </p>
      </Section>

      <Section title="Handler and root wiring">
        <p>
          The{" "}
          <code className="font-mono text-[13px] text-zinc-200">handler</code>{" "}
          package owns the HTTP layer, and the root assembles it from the magic
          link service.
        </p>
        <Code
          lang="go"
          filename="handler/magic_link.go"
          code={`// handler/magic_link.go:18
type MagicLinkHandler struct

// handler/magic_link.go:27
type MagicLinkHandlerOption func(*MagicLinkHandler)

// handler/magic_link.go:30
func WithMagicLinkHandlerConfig(cfg *config.Config) MagicLinkHandlerOption

// handler/magic_link.go:37
func WithMagicLinkHandlerLimiters(emailLimiter, ipLimiter ratelimit.RateLimiter) MagicLinkHandlerOption

// handler/magic_link.go:45
func WithMagicLinkHandlerIPResolver(r *ratelimit.IPResolver) MagicLinkHandlerOption

// handler/magic_link.go:52
func NewMagicLinkHandler(svc magiclink.Service, opts ...MagicLinkHandlerOption) *MagicLinkHandler

// handler/magic_link.go:81
func (h *MagicLinkHandler) Initiate(w http.ResponseWriter, r *http.Request)

// handler/magic_link.go:113
func (h *MagicLinkHandler) Verify(w http.ResponseWriter, r *http.Request)`}
        />
        <Code
          lang="go"
          syncKey="magic-link-handler"
          tabs={[
            {
              label: "handler/auth.go",
              filename: "handler/auth.go",
              code: `// Token-free landing shell for the fragment exchange.
// handler/auth.go:1002
func (h *Handler) ServeMagicLinkLanding(w http.ResponseWriter, r *http.Request)`,
            },
            {
              label: "handler/handler.go",
              filename: "handler/handler.go",
              code: `// handler/handler.go:110
func WithMagicLinkService(svc magiclink.Service) Option

// handler/handler.go:117
func WithMagicLinkLimiters(emailLimiter, ipLimiter ratelimit.RateLimiter) Option`,
            },
            {
              label: "goauth.go",
              filename: "goauth.go",
              code: `// goauth.go:60-61 (assigned at 726)
Auth.MagicLink magiclink.Service // nil when disabled

// goauth.go:416
func NewWithStore(store db.Store, cfg config.Config, opts ...Option) (*Auth, error)`,
            },
          ]}
        />
        <Callout variant="note" title="Route groups">
          <p>
            Both{" "}
            <code className="font-mono text-[12px]">
              POST /auth/magic-link
            </code>{" "}
            and{" "}
            <code className="font-mono text-[12px]">
              POST /auth/magic-link/verify
            </code>{" "}
            are wrapped in pre-auth CSRF.{" "}
            <code className="font-mono text-[12px]">
              GET /auth/magic-link/verify
            </code>{" "}
            is registered raw because the token travels in the URL fragment,
            never in the request line (handler/handler.go:600-616).
          </p>
        </Callout>
      </Section>

      <Section title="Referenced domain types">
        <p>
          Magic links reuse the core user, session, and token models rather
          than defining a parallel set.
        </p>
        <Code
          lang="go"
          code={`// db/models.go:166-174
type MagicLinkToken struct {
	ID         uuid.UUID
	UserID     uuid.UUID
	Email      string
	TokenHash  []byte \`json:"-"\`
	ExpiresAt  time.Time
	ConsumedAt *time.Time
	CreatedAt  time.Time
}

// db/models.go:91-97
type SessionType string
const (
	SessionTypeCookie SessionType = "cookie"
	SessionTypeBearer SessionType = "bearer"
)

// db/models.go:35-42
type UserView struct {
	ID                uuid.UUID
	Email             string
	CredentialVersion uint32
	EmailVerified     bool
	CreatedAt         time.Time
	UpdatedAt         time.Time
}`}
        />
        <KeyTable
          rows={[
            [
              "MagicLinkToken",
              "One row per issued link. TokenHash is json:\"-\" and excluded from logs; Email is the address the link was sent to, rechecked at redemption.",
            ],
            [
              "SessionType",
              "Chooses the transport for the session minted after verification. The magic link handler always passes SessionTypeCookie.",
            ],
            [
              "UserView",
              "Secret-free projection returned in VerifyResult.User; includes EmailVerified and CredentialVersion.",
            ],
            [
              "session.Session",
              "Session payload returned in VerifyResult.Session alongside the raw token that the handler writes to the cookie.",
            ],
          ]}
        />
      </Section>

      <Section title="Configuration">
        <KeyTable
          rows={[
            [
              "Enabled (config.go:235)",
              "Turns the feature on. When false no magic link service or routes are built.",
            ],
            [
              "TokenTTL (config.go:236)",
              "Link lifetime. Default 15m (245); valid range 5m-60m (266-268).",
            ],
            [
              "RateLimitWindow (config.go:237)",
              "Sliding window shared by the email and IP limiters. Default 15m (246).",
            ],
            [
              "RateLimitMax (config.go:238)",
              "Max initiations per email in the window. Default 5 (247).",
            ],
            [
              "RateLimitIPMax (config.go:239)",
              "Max initiations per IP in the window. Default 20 (248).",
            ],
          ]}
        />
        <Code
          lang="go"
          code={`cfg := config.DefaultMagicLinkConfig() // config.go:243-249
cfg.Enabled = true
cfg.TokenTTL = 15 * time.Minute
if err := cfg.Validate(); err != nil {
	log.Fatal(err) // INVALID_CONFIG outside 5m-60m or negative limits
}`}
        />
        <p>
          <code className="font-mono text-[13px] text-zinc-200">Validate</code>{" "}
          applies defaults first, then enforces the invariants
          (config/config.go:253-277): a token TTL inside 5m-60m and
          non-negative rate-limit values.
        </p>
      </Section>

      <Section title="Service wiring">
        <p>
          <code className="font-mono text-[13px] text-zinc-200">
            magiclink.NewService
          </code>{" "}
          returns{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            (magiclink.Service, error)
          </code>{" "}
          and fails fast on a nil config, store, magic-link store, session
          service, or email dispatcher (magiclink/service.go:63-89). The
          token store comes from{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            db.Store.MagicLinkTokens()
          </code>{" "}
          (db/store.go:348).
        </p>
        <Code
          lang="go"
          code={`magicLinkSvc, err := magiclink.NewService(magiclink.Dependencies{
	Config:          &cfg,
	Store:           store,
	MagicLinkStore:  store.MagicLinkTokens(),
	SessionSvc:      sessionSvc,
	EmailDispatcher: emailDispatcher,
	TOTPSvc:         totpSvc,        // optional: omit to skip the 2FA handoff
	HookDispatcher:  hookDispatcher, // optional: nil-safe
	AuditSvc:        auditSvc,       // optional: nil disables audit writes
})
if err != nil {
	log.Fatal(err)
}`}
        />
        <KeyTable
          rows={[
            [
              "Persistence",
              "Table magic_link_tokens (db/gorm/models.go:214). Migrations 000018_create_magic_link_tokens and 000019_add_magic_link_token_email ship with up/down files, plus MySQL variants (db/gorm/migrations).",
            ],
            [
              "Root gating",
              "goauth.NewWithStore builds the service only when cfg.MagicLink.Enabled (goauth.go:677-711). It also requires EmailHooks.SendMagicLinkEmail and returns INVALID_CONFIG otherwise (678-681).",
            ],
            [
              "Store resolution",
              "The root prefers a store exposing MagicLinkTokens() and falls back to a store that itself implements db.MagicLinkTokenStore (682-690).",
            ],
          ]}
        />
      </Section>

      <Section title="Email delivery">
        <KeyTable
          rows={[
            [
              "MagicLinkEmailPayload",
              "email/email.go:28-34 — UserID, To, Token, URL string; ExpiresAt time.Time.",
            ],
            [
              "SendMagicLinkEmail",
              "DispatcherConfig field (email/email.go:70) of type SendMagicLinkEmailFunc (42-43): func(ctx, payload) error.",
            ],
            [
              "email.Hooks.SendMagicLinkEmail",
              "Simple callback (email/hooks.go:18; type at 12): func(ctx, recipient, token string) error.",
            ],
            [
              "BuildMagicLinkURL",
              "email/email.go:59-61 — returns {BaseURL}/auth/magic-link/verify#token={token}. The fragment keeps the token out of request lines, access logs, and Referer.",
            ],
            [
              "DispatchMagicLink",
              "email/dispatcher.go:125-148 — fills payload.URL (144) and dispatches. The Dispatcher interface is 19-24, including Shutdown at 23.",
            ],
          ]}
        />
        <Code
          lang="go"
          code={`dispatcherCfg := email.DispatcherConfig{
	BaseURL: "https://app.example.com",
	SendMagicLinkEmail: func(ctx context.Context, p email.MagicLinkEmailPayload) error {
		return mailer.Send(ctx, p.To, "Sign in to Example", p.URL)
	},
}

// Or the simple hooks form (email/hooks.go:12,18):
hooksCfg := email.Hooks{
	SendMagicLinkEmail: func(ctx context.Context, recipient, token string) error {
		url := email.BuildMagicLinkURL("https://app.example.com", token)
		return mailer.Send(ctx, recipient, "Sign in to Example", url)
	},
}`}
        />
      </Section>
    </div>
  );
}
