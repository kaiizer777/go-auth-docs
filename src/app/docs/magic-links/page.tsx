import type { Metadata } from "next";
import {
  Callout,
  Code,
  EndpointTable,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "Magic links — go-auth",
  description:
    "Passwordless email magic links: single-use hashed tokens, anti-enumeration initiation, mailbox proof, TOTP handoff, rate limits, and the full 0.6.0 API surface.",
};

export default function MagicLinks() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="Magic links"
        lede="Passwordless sign-in by email in go-auth 0.6.0: single-use hashed tokens, anti-enumeration initiation, mailbox proof, TOTP handoff, and separate email and IP rate limits."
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

      <Section title="Endpoints">
        <EndpointTable
          rows={[
            [
              "POST",
              "/auth/magic-link",
              "Pre-auth CSRF; strict JSON {\"email\"}; 200 generic message; 429 on rate limit; MAGIC_LINK_NOT_ENABLED when disabled (handler/handler.go:612; handler/magic_link.go:81-110).",
            ],
            [
              "GET",
              "/auth/magic-link/verify",
              "Token-free landing shell, registered raw with no CSRF, served by Handler.ServeMagicLinkLanding (handler/handler.go:613-614; handler/auth.go:1002). The token rides in the URL fragment and is exchanged client-side by the bundled /auth/email-link.js (served at handler/handler.go:593-596).",
            ],
            [
              "POST",
              "/auth/magic-link/verify",
              "Pre-auth CSRF; strict JSON {\"token\"}; cookie session or TOTP handoff; Cache-Control: no-store, private (handler/handler.go:615; handler/magic_link.go:113-158; cache header at 114).",
            ],
          ]}
        />
        <p>
          Both POST bodies are decoded by the shared{" "}
          <code className="font-mono text-[13px] text-zinc-200">decodeJSON</code>
          , which rejects unknown fields and trailing data.
        </p>
        <div className="space-y-2">
          <JsonDrawer
            title="POST /auth/magic-link"
            status={200}
            statusLabel="OK"
            data={{
              message:
                "If an account exists for that email, a magic link has been sent.",
            }}
          />
          <JsonDrawer
            title="POST /auth/magic-link/verify (TOTP handoff)"
            status={200}
            statusLabel="OK"
            data={{
              two_factor_required: true,
              challenge_token: "challenge-token-placeholder",
              expires_in: 600,
            }}
          />
          <JsonDrawer
            title="POST /auth/magic-link/verify (cookie session)"
            status={200}
            statusLabel="OK"
            data={{
              user: {
                ID: "6f1c2a9e-0000-4000-8000-000000000001",
                Email: "you@example.com",
                CredentialVersion: 3,
                EmailVerified: true,
                CreatedAt: "2026-12-01T10:00:00Z",
                UpdatedAt: "2026-12-01T10:00:00Z",
              },
              session: {
                id: "6f1c2a9e-0000-4000-8000-000000000002",
                user_id: "6f1c2a9e-0000-4000-8000-000000000001",
                session_type: "cookie",
                created_at: "2026-12-01T10:00:00Z",
                expires_at: "2026-12-02T10:00:00Z",
              },
            }}
          />
        </div>
        <Callout variant="info" title="expires_in is derived">
          <p>
            The TOTP handoff TTL is{" "}
            <code className="font-mono text-[12px]">
              TOTP.ChallengeTokenTTL
            </code>{" "}
            in seconds, falling back to 300 when unset
            (handler/magic_link.go:137-147).
          </p>
        </Callout>
      </Section>

      <Section title="Anti-enumeration">
        <p>
          Magic link initiation never reveals whether an address has an
          account. An unknown address performs the same token-generation work
          as a known one and returns nil (magiclink/service.go:101-109).
        </p>
        <p>
          A dispatch failure is treated the same way: it logs only a safe code
          and error type, deletes the unusable token, and returns nil so the
          caller still sees success (magiclink/service.go:135-152). The handler
          always answers with the same generic 200 message
          (handler/magic_link.go:107-109). Mailbox proof failures also collapse
          into one answer.
        </p>
        <Callout variant="security" title="Keep the generic response">
          <p>
            Do not branch the initiate response on user existence, store
            errors, or email delivery. The equal-work and equal-answer rules
            are what prevent account discovery; the token in the email is the
            only signal.
          </p>
        </Callout>
      </Section>

      <Section title="Token lifecycle">
        <KeyTable
          rows={[
            [
              "Mint",
              "crypto.GenerateToken produces an opaque token (magiclink/service.go:111-114); only its hash is stored as TokenHash (121) in db.MagicLinkToken.",
            ],
            [
              "Expiry",
              "ExpiresAt is now + MagicLink.TokenTTL (122); the TTL is capped at 60m by config validation.",
            ],
            [
              "Single use",
              "Verify consumes by hash (ConsumeByHash, 177). Invalid, expired, and replayed tokens all collapse into one MAGIC_LINK_TOKEN_INVALID answer (178-186).",
            ],
            [
              "Address changed",
              "A token minted for an address the account no longer owns is spent but never authenticates (199-202).",
            ],
            [
              "Mailbox proof",
              "completeMailboxProof (289-345): GetByIDExclusive under lock (296), recheck the normalized address (302-304), early return if already verified (307-310), SetEmailVerified (311), promote the claim with Claim(..., true) (316), IncrementCredentialVersion (319), purge unverified links (322), then delete magic-link tokens (325), verification tokens (328), and sessions (331).",
            ],
          ]}
        />
        <Callout variant="warning" title="Proof rotates credentials">
          <p>
            Redeeming a link for an unverified mailbox rotates the credential
            version and deletes existing sessions. That is deliberate: the
            proof promotes the account and revokes anything minted before the
            mailbox was trusted.
          </p>
        </Callout>
      </Section>

      <Section title="TOTP handoff">
        <p>
          When TOTP is enabled for the user, Verify does not mint a session.
          It issues a challenge token instead and returns{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            RequiresTOTP
          </code>{" "}
          plus{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            ChallengeToken
          </code>{" "}
          (magiclink/service.go:217-240).
        </p>
        <Code
          lang="json"
          code={`// POST /auth/magic-link/verify  {"token":"<from the URL fragment>"}
// → 200 (handler/magic_link.go:137-147)
{"two_factor_required":true,"challenge_token":"...","expires_in":600}

// The user then completes the ordinary TOTP flow:
// POST /auth/totp/verify → session issued (cookie mode sets the cookie)`}
        />
        <p>
          Terminal TOTP challenge errors require requesting a new magic link
          (CHANGELOG.md:40). The challenge token is short-lived and is not a
          session.
        </p>
      </Section>

      <Section title="Rate limits">
        <KeyTable
          rows={[
            [
              "Initiate — IP first",
              "magiclink_initiate_ip: limiter runs before the email limiter (handler/magic_link.go:93-100).",
            ],
            [
              "Initiate — email",
              "magiclink: keyed by the normalized address (handler/magic_link.go:97).",
            ],
            [
              "Verify",
              "magiclink_verify_ip: keyed by client IP (handler/magic_link.go:127-130).",
            ],
            [
              "Excess",
              "429 RATE_LIMIT_EXCEEDED written by autherr.WriteJSON (94, 98, 128). No Retry-After header is set.",
            ],
          ]}
        />
        <p>
          Limits default to 5 initiations per email and 20 per IP in a 15m
          window (config/config.go:245-248). The verify route reuses the IP
          limiter with its own{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            magiclink_verify_ip:
          </code>{" "}
          key, so its budget is counted separately from initiation.
        </p>
      </Section>

      <Section title="Hooks and audit">
        <KeyTable
          rows={[
            [
              "OnMagicLinkRequested",
              "magiclink/service.go:154-160 — fires after a successful dispatch.",
            ],
            [
              "OnMagicLinkVerified",
              "magiclink/service.go:227-233 in the TOTP branch and 248-255 in the session branch.",
            ],
            [
              "OnMagicLinkFailed",
              "magiclink/service.go:352-358 — emitted by emitFailure with the failure reason.",
            ],
            [
              "hooks.Hooks fields",
              "hooks/hooks.go:51-53 — OnMagicLinkRequested, OnMagicLinkVerified, OnMagicLinkFailed.",
            ],
            [
              "magic_link.requested",
              "Audit event at magiclink/service.go:161.",
            ],
            [
              "magic_link.verified",
              "Audit event with {\"requires_totp\":true} at 234 or {\"requires_totp\":false} at 256.",
            ],
            [
              "magic_link.failed",
              "Audit event with {\"reason\":\"<reason>\"} at 359.",
            ],
          ]}
        />
        <p>
          recordAudit (magiclink/service.go:362-379) writes only when an audit
          service was supplied; a failed audit write is logged as a warning and
          never fails the request.
        </p>
      </Section>

      <Section title="Errors">
        <KeyTable
          rows={[
            [
              "400 MAGIC_LINK_NOT_ENABLED",
              "Feature disabled (magiclink/service.go:93,166-167).",
            ],
            [
              "400 MAGIC_LINK_TOKEN_INVALID",
              "Invalid, expired, replayed, or address-changed token (magiclink/service.go:174,185).",
            ],
            [
              "400 INVALID_EMAIL",
              "Empty email (magiclink/service.go:98; handler/magic_link.go:88).",
            ],
            [
              "400 INVALID_TOKEN",
              "Empty token in the verify body (handler/magic_link.go:122).",
            ],
            [
              "409 EMAIL_ALREADY_EXISTS",
              "Mailbox-proof claim conflict (magiclink/service.go:270-271).",
            ],
            [
              "429 RATE_LIMIT_EXCEEDED",
              "Limiter exceeded (handler/magic_link.go:94,98,128).",
            ],
            [
              "500 DATABASE_ERROR / INTERNAL_ERROR",
              "Store or token-generation failures (magiclink/service.go:113,188,281).",
            ],
          ]}
        />
        <p>
          Status mapping is centralized in{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr/errors.go:110-137
          </code>
          . The handler writes every service error through{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.WriteJSON
          </code>
          , so callers get the same {"{"}code, message{"}"} envelope as the rest
          of the library.
        </p>
      </Section>
    </div>
  );
}
