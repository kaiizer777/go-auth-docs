import type { Metadata } from "next";
import Link from "next/link";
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

      <Callout variant="info" title="Go API reference">
        <p>
          The full <code>passkey</code> package surface now lives in{" "}
          <Link href="/docs/api-reference/identity#passkey-webauthn-ceremonies-credentials">
            API: Identity &amp; Auth
          </Link>
          .
        </p>
      </Callout>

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

// handler/passkey.go:35-41
func WithPasskeyHandlerRateLimiters(l ratelimit.RateLimiters) PasskeyOption
// reads PasskeyRegister and PasskeyRegisterIP; nil fields stay unthrottled

// handler/passkey.go:44-51
func NewPasskeyHandler(
	svc passkey.Service,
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
              code: `// handler/handler.go:175
func WithPasskeyService(ps passkey.Service) Option

// handler/handler.go:196
func WithRateLimiters(l ratelimit.RateLimiters) Option
// PasskeyRegister / PasskeyRegisterIP set the passkey registration limiters`,
            },
            {
              label: "goauth.go",
              filename: "goauth.go",
              code: `// goauth.go:762 (unexported passkeySvc field)
func (a *Auth) PasskeyService() passkey.Service // fail-closed stub when WebAuthn is disabled

// goauth.go:141
func WithRateLimiters(l ratelimit.RateLimiters) Option
// PasskeyRegister / PasskeyRegisterIP set the passkey registration limiters`,
            },
          ]}
        />
        <Code
          lang="go"
          code={`auth, err := goauth.NewWithStore(store, cfg,
	goauth.WithRateLimiters(ratelimit.RateLimiters{
		PasskeyRegister:   registerLimiter,
		PasskeyRegisterIP: registerIPLimiter,
	}),
)
if err != nil {
	log.Fatal(err)
}
// Auth.PasskeyService() returns a fail-closed stub when cfg.WebAuthn.Enabled is false.`}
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
            (passkey.Service, error)
          </code>{" "}
          and takes{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            db.PasskeyStore
          </code>{" "}
          (<code>Users()</code>, <code>WebAuthn()</code>; db/store.go:381-383).
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            It validates both the store (<code>nilcheck.IsNil</code>; a nil
            store returns <code>autherr.CodeInvalidConfig</code>) and{" "}
            <code>cfg.Validate()</code> (passkey/service.go:55-65).
          </li>
          <li>
            The root asserts <code>db.PasskeyStore</code> only when{" "}
            <code>cfg.WebAuthn.Enabled</code>, failing boot with{" "}
            <code>autherr.CodeDatabaseError</code> when the capability is
            missing (goauth.go:353-357).
          </li>
          <li>
            <code>SetIPResolver</code> supplies the resolver used for audit and
            hook IPs; when nil the service uses <code>r.RemoteAddr</code>{" "}
            (passkey/service.go:50-52,353-360).
          </li>
        </ul>
        <Code
          lang="go"
          code={`// store implements db.PasskeyStore (Users(), WebAuthn()).
passkeySvc, err := passkey.NewService(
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
            Auth.PasskeyService()
          </code>{" "}
          (returns a fail-closed stub when disabled).
        </p>
      </Section>
    </div>
  );
}
