import type { Metadata } from "next";
import {
  Callout,
  Code,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "Passkeys Setup & Wiring — go-auth",
  description:
    "Configure WebAuthn, construct the passkey service, mount the handler routes, and wire rate limiters.",
};

export default function PasskeysSetupWiring() {
  return (
    <div>
      <PageHeader
        kicker="Guides · Passkeys"
        title="Setup & Wiring"
        lede="Configure WebAuthn, construct the passkey service, mount the handler routes, and wire rate limiters."
      />

      <Section title="API surface (passkey, full reference)">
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
          code={`// passkey/service.go:28
type Service struct

// passkey/service.go:39-41
func (s *Service) SetIPResolver(r *ratelimit.IPResolver)

// passkey/service.go:44-77
func NewService(
	cfg config.WebAuthnConfig,
	store db.Store,
	hookDispatcher *hooks.Dispatcher,
	hookCfg *hooks.Hooks,
	auditSvc audit.Service,
) (*Service, error)

// passkey/service.go:80-114
func (s *Service) BeginRegistration(ctx context.Context, userID uuid.UUID) (*protocol.CredentialCreation, error)

// passkey/service.go:117-191
func (s *Service) FinishRegistration(ctx context.Context, userID uuid.UUID, name string, r *http.Request) (*db.WebAuthnCredential, error)

// passkey/service.go:195-207
func (s *Service) BeginLogin(ctx context.Context, _ string) (*protocol.CredentialAssertion, error)

// passkey/service.go:210-293
func (s *Service) FinishLogin(ctx context.Context, r *http.Request) (*db.User, error)

// passkey/service.go:296-304
func (s *Service) ListCredentials(ctx context.Context, userID uuid.UUID) ([]*db.WebAuthnCredential, error)

// passkey/service.go:307-324
func (s *Service) DeleteCredential(ctx context.Context, userID uuid.UUID, credID uuid.UUID, r *http.Request) error`}
        />
        <KeyTable
          rows={[
            [
              "Service",
              "WebAuthn ceremonies and credential management backed by db.Store; holds the webauthn instance, config, hook dispatcher, audit service, and optional IP resolver.",
            ],
            [
              "SetIPResolver",
              "Supplies the resolver for the IP recorded in passkey audit events and hook payloads; a nil resolver falls back to r.RemoteAddr.",
            ],
            [
              "NewService",
              "Validates the store with nilcheck.IsNil and cfg.Validate(), builds the go-webauthn relying party, and returns the service.",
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
          <strong className="text-zinc-200">Sentinel errors:</strong> the
          package exports none at v0.6.0. Failures surface as{" "}
          <code className="font-mono text-[13px] text-zinc-200">autherr</code>{" "}
          values, and store errors pass through unchanged
          (passkey/service.go:89,93,150,154,183,258,285,316-317).
        </p>
        <KeyTable
          rows={[
            ["DATABASE_ERROR", "passkey/service.go:52"],
            ["INTERNAL_ERROR", "passkey/service.go:67,108,147,229"],
            ["VALIDATION_ERROR", "passkey/service.go:85,127,131,216,314"],
            ["INVALID_TOKEN", "passkey/service.go:140,143,225"],
            ["INVALID_CREDENTIALS", "passkey/service.go:160,255,267,281"],
          ]}
        />
      </Section>

      <Section title="Handler and root wiring">
        <p>
          The{" "}
          <code className="font-mono text-[13px] text-zinc-200">handler</code>{" "}
          package owns the HTTP layer, and the root assembles it from the
          passkey service.
        </p>
        <Code
          lang="go"
          filename="handler/passkey.go"
          code={`// handler/passkey.go:19-27
type PasskeyHandler struct

// handler/passkey.go:30
type PasskeyOption func(*PasskeyHandler)

// handler/passkey.go:34-38
func WithPasskeyHandlerRegisterLimiters(limiter ratelimit.RateLimiter) PasskeyOption

// handler/passkey.go:42-46
func WithPasskeyHandlerRegisterIPLimiters(limiter ratelimit.RateLimiter) PasskeyOption

// handler/passkey.go:50-77
func NewPasskeyHandler(
	svc *passkey.Service,
	sessionSvc session.Service,
	cfg *config.Config,
	ipLimiter ratelimit.RateLimiter,
	ipResolver *ratelimit.IPResolver,
	opts ...PasskeyOption,
) *PasskeyHandler`}
        />
        <KeyTable
          rows={[
            [
              "BeginRegistration",
              "POST /auth/passkeys/register/begin (handler/passkey.go:89)",
            ],
            [
              "FinishRegistration",
              "POST /auth/passkeys/register/finish (handler/passkey.go:111)",
            ],
            [
              "BeginLogin",
              "POST /auth/passkeys/login/begin (handler/passkey.go:148)",
            ],
            [
              "FinishLogin",
              "POST /auth/passkeys/login/finish (handler/passkey.go:170)",
            ],
            [
              "ListCredentials",
              "GET /auth/passkeys (handler/passkey.go:222)",
            ],
            [
              "DeleteCredential",
              "DELETE /auth/passkeys/{id} (handler/passkey.go:255)",
            ],
          ]}
        />
        <Code
          lang="go"
          syncKey="passkey-root-wiring"
          tabs={[
            {
              label: "handler/handler.go",
              filename: "handler/handler.go",
              code: `// handler/handler.go:183
func WithPasskeyService(ps *passkey.Service) Option

// handler/handler.go:278
func WithPasskeyRegisterLimiters(limiter ratelimit.RateLimiter) Option

// handler/handler.go:286
func WithPasskeyRegisterIPLimiters(limiter ratelimit.RateLimiter) Option`,
            },
            {
              label: "goauth.go",
              filename: "goauth.go",
              code: `// goauth.go:58-59
Auth.Passkey *passkey.Service // nil when WebAuthn is disabled; assigned at 725

// goauth.go:326
func WithPasskeyRegisterRateLimiters(limiter ratelimit.RateLimiter) Option

// goauth.go:337
func WithPasskeyRegisterIPRateLimiters(limiter ratelimit.RateLimiter) Option`,
            },
          ]}
        />
        <Code
          lang="go"
          code={`auth, err := goauth.NewWithStore(store, cfg,
	goauth.WithPasskeyRegisterRateLimiters(registerLimiter),
	goauth.WithPasskeyRegisterIPRateLimiters(registerIPLimiter),
)
if err != nil {
	log.Fatal(err)
}
// auth.Passkey is non-nil only when cfg.WebAuthn.Enabled (goauth.go:493-499).`}
        />
        <Callout variant="note" title="Route groups">
          <p>
            The authed passkey routes are nested inside the session-handler
            gate, wrapped as{" "}
            <code className="font-mono text-[12px]">RequireAuth</code> plus CSRF
            (handler/handler.go:618-686; the passkey block is 672-685). The
            pre-auth login routes mount whenever the passkey service exists
            (handler/handler.go:687-701). Root handler options are assembled at
            goauth.go:642-644.
          </p>
        </Callout>
      </Section>

      <Section title="Configuration">
        <KeyTable
          rows={[
            [
              "Enabled (config.go:294)",
              "Enables passkey registration and login. When false no service and no passkey routes are built.",
            ],
            [
              "RPID (config.go:295)",
              'Bare domain such as "example.com"; no scheme, no wildcard.',
            ],
            [
              "RPDisplayName (config.go:296)",
              "Human-readable relying-party name shown by the authenticator.",
            ],
            [
              "RPOrigins (config.go:297)",
              "Allowed http/https origins; wildcards are forbidden.",
            ],
            [
              "ChallengeTTL (config.go:298)",
              "Challenge lifetime. Default 5m (305); valid range 1m-30m (339-341).",
            ],
            [
              "UserVerification (config.go:299)",
              'Default "preferred" (306); allowed "preferred" or "required" (342-344).',
            ],
          ]}
        />
        <Code
          lang="go"
          code={`cfg := config.DefaultWebAuthnConfig() // 5m challenge TTL, "preferred"
cfg.Enabled = true
cfg.RPID = "example.com"
cfg.RPDisplayName = "Example App"
cfg.RPOrigins = []string{"https://example.com"}
cfg.UserVerification = "required"
if err := cfg.Validate(); err != nil {
	log.Fatal(err) // INVALID_CONFIG on any invariant violation
}`}
        />
        <p>
          <code className="font-mono text-[13px] text-zinc-200">Validate</code>{" "}
          applies defaults first, then enforces the invariants
          (config/config.go:310-346): a non-empty, wildcard-free, scheme-free
          RPID (321); a non-empty RPDisplayName (324); non-empty RPOrigins that
          are each valid http/https URLs without wildcards (327-337); a 1m-30m
          ChallengeTTL (339); and a preferred-or-required UserVerification
          (342).
        </p>
        <Callout variant="warning" title="RP ID must match the origin">
          <p>
            The RP ID must equal the origin&apos;s effective domain or a
            registrable-domain suffix of it, and every origin the app is served
            from must be listed in RPOrigins. Otherwise the browser refuses the
            ceremony (config/config.go:321-337).
          </p>
        </Callout>
      </Section>

      <Section title="Service construction">
        <p>
          <code className="font-mono text-[13px] text-zinc-200">
            passkey.NewService
          </code>{" "}
          returns{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            (*passkey.Service, error)
          </code>{" "}
          and validates both the store (nilcheck.IsNil) and cfg.Validate()
          (passkey/service.go:43-77). SetIPResolver supplies the resolver used
          for audit and hook IPs; when nil the service uses r.RemoteAddr
          (passkey/service.go:38-41,353-360).
        </p>
        <Code
          lang="go"
          code={`passkeySvc, err := passkey.NewService(
	cfg.WebAuthn,
	store,
	hookDispatcher,
	&hooksCfg,
	auditSvc,
)
if err != nil {
	log.Fatal(err)
}
passkeySvc.SetIPResolver(ipResolver) // optional; nil falls back to r.RemoteAddr`}
        />
        <p>
          The root constructs the service only when{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            cfg.WebAuthn.Enabled
          </code>{" "}
          and exposes it as{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            Auth.Passkey
          </code>{" "}
          (goauth.go:493-499,58-59).
        </p>
      </Section>
    </div>
  );
}
