import type { Metadata } from "next";
import Link from "next/link";
import { Callout, Code, KeyTable, PageHeader, Section } from "@/components";

export const metadata: Metadata = {
  title: "Magic links · Setup & Wiring — go-auth",
  description:
    "Wire the magiclink service in go-auth 0.7.0: package surface, handler and root options, domain types, configuration, service construction, and email delivery.",
};

export default function MagicLinksSetupWiring() {
  return (
    <div>
      <PageHeader
        kicker="Guides · Magic links"
        title="Setup & Wiring"
        lede="Construct and mount the magiclink service: exported surface, handler and root options, domain types, configuration, service dependencies, and email delivery."
      />

      <Callout variant="info" title="Go API reference">
        <p>
          The full <code>magiclink</code> package surface now lives in{" "}
          <Link href="/docs/api-reference/identity#magiclink-passwordless-email-links">
            API: Identity &amp; Auth
          </Link>
          .
        </p>
      </Callout>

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

// handler/magic_link.go:39
func WithMagicLinkHandlerRateLimiters(l ratelimit.RateLimiters) MagicLinkHandlerOption
// reads MagicLink and MagicLinkIP; nil fields stay unthrottled

// handler/magic_link.go:47
func WithMagicLinkHandlerIPResolver(r *ratelimit.IPResolver) MagicLinkHandlerOption

// handler/magic_link.go:54
func NewMagicLinkHandler(svc magiclink.Service, opts ...MagicLinkHandlerOption) *MagicLinkHandler

// handler/magic_link.go:83
func (h *MagicLinkHandler) Initiate(w http.ResponseWriter, r *http.Request)

// handler/magic_link.go:115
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

// handler/handler.go:196
func WithRateLimiters(l ratelimit.RateLimiters) Option
// MagicLink / MagicLinkIP set the magic-link email and IP limiters`,
            },
            {
              label: "goauth.go",
              filename: "goauth.go",
              code: `// goauth.go:771 (unexported magicLinkSvc field)
func (a *Auth) MagicLinkService() magiclink.Service // fail-closed stub when disabled

// goauth.go:267
func NewWithStore(store db.CoreStore, cfg config.Config, opts ...Option) (*Auth, error)

// goauth.go:141
func WithRateLimiters(l ratelimit.RateLimiters) Option
// MagicLink / MagicLinkIP set both root magic-link limiters`,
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
          than defining a parallel set. Identifiers use{" "}
          <code>github.com/google/uuid</code> <code>uuid.UUID</code> (v1.6.0,
          intentionally retained as the v1 identifier type);{" "}
          <code>uuid.Nil</code> is the unset sentinel.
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
        <p>
          Raw session tokens are never exposed via request-context accessors in
          v0.7.0.
        </p>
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
          and fails fast:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            A nil <code>Config</code>, <code>Store</code>, or{" "}
            <code>MagicLinkStore</code> returns <code>INVALID_CONFIG</code> (
            <code>autherr.CodeInvalidConfig</code>), while a nil{" "}
            <code>SessionSvc</code> or <code>EmailDispatcher</code> returns{" "}
            <code>INTERNAL_ERROR</code> (magiclink/service.go:63-77).
          </li>
          <li>
            <code>Dependencies.Store</code> is{" "}
            <code>db.MagicLinkBackingStore</code> (Users, Sessions,
            VerificationTokens, ClaimedEmails, MagicLinkTokens, Transaction;
            db/store.go:370-377); the token store comes from{" "}
            <code>db.MagicLinkBackingStore.MagicLinkTokens()</code>{" "}
            (db/store.go:375).
          </li>
          <li>
            When <code>cfg.MagicLink.Enabled</code>,{" "}
            <code>goauth.NewWithStore</code> asserts{" "}
            <code>db.MagicLinkBackingStore</code> and fails boot with{" "}
            <code>autherr.CodeDatabaseError</code> when the bundle is missing
            (goauth.go:535-539).
          </li>
        </ul>
        <Code
          lang="go"
          code={`// store implements db.MagicLinkBackingStore.
magicLinkSvc, err := magiclink.NewService(magiclink.Dependencies{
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
              "Table magic_link_tokens with up/down migrations plus MySQL variants.",
            ],
            [
              "Root gating",
              "goauth.NewWithStore builds only when cfg.MagicLink.Enabled and EmailHooks.SendMagicLinkEmail is set.",
            ],
            [
              "Store resolution",
              "The root asserts db.MagicLinkBackingStore and resolves the token store from backingStore.MagicLinkTokens().",
            ],
          ]}
        />
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            Table <code>magic_link_tokens</code>{" "}
            (<code>db/gorm/models.go:214</code>). Migrations{" "}
            <code>000018_create_magic_link_tokens</code> and{" "}
            <code>000019_add_magic_link_token_email</code> ship with up/down
            files, plus MySQL variants (<code>db/gorm/migrations</code>).
          </li>
          <li>
            <code>goauth.NewWithStore</code> builds the service only when{" "}
            <code>cfg.MagicLink.Enabled</code> (<code>goauth.go:530</code>). It
            also requires <code>EmailHooks.SendMagicLinkEmail</code> and
            returns <code>INVALID_CONFIG</code> otherwise (
            <code>:531-533</code>).
          </li>
          <li>
            The root asserts <code>db.MagicLinkBackingStore</code> (
            <code>goauth.go:535-539</code>) and obtains the token store from{" "}
            <code>backingStore.MagicLinkTokens()</code> (<code>:540</code>); a
            store without the bundle fails boot with{" "}
            <code>CodeDatabaseError</code>.
          </li>
        </ul>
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
