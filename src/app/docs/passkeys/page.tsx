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
  title: "Passkeys / WebAuthn — go-auth",
  description:
    "WebAuthn passkey registration and discoverable login, single-use challenges, clone detection, credential management, and per-step rate limits.",
};

export default function Passkeys() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="Passkeys / WebAuthn"
        lede="Passwordless WebAuthn registration and discoverable login, single-use time-bounded challenges, sign-count and clone detection, credential management, and per-step rate limits."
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

      <Section title="Endpoints">
        <EndpointTable
          rows={[
            [
              "POST",
              "/auth/passkeys/register/begin",
              "Authed: RequireAuth + CSRF (handler/handler.go:677-678)",
            ],
            [
              "POST",
              "/auth/passkeys/register/finish?name=",
              "Authed: RequireAuth + CSRF (handler/handler.go:679-680)",
            ],
            [
              "GET",
              "/auth/passkeys",
              "Authed: RequireAuth + CSRF (handler/handler.go:681-682)",
            ],
            [
              "DELETE",
              "/auth/passkeys/{id}",
              "Authed: RequireAuth + CSRF (handler/handler.go:683-684)",
            ],
            [
              "POST",
              "/auth/passkeys/login/begin",
              "Pre-auth CSRF (handler/handler.go:697-698)",
            ],
            [
              "POST",
              "/auth/passkeys/login/finish",
              "Pre-auth CSRF (handler/handler.go:699-700)",
            ],
          ]}
        />
        <p>
          The authed group is nested inside the session-handler check, with{" "}
          <code className="font-mono text-[13px] text-zinc-200">sessionWrap</code>{" "}
          ={" "}
          <code className="font-mono text-[13px] text-zinc-200">
            RequireAuth(csrfMw(...))
          </code>{" "}
          (handler/handler.go:618-686; wrapper 621-623). The pre-auth group
          mounts whenever the passkey service is non-nil
          (handler/handler.go:687-701).
        </p>
      </Section>

      <Section title="Response shapes">
        <KeyTable
          rows={[
            [
              "Registration 201",
              "{id, name, backup_eligible, backup_state, transports?, created_at} (handler/passkey.go:79-86; written 133-140). transports is omitted when empty.",
            ],
            [
              "List 200",
              '{"credentials":[...]} (handler/passkey.go:240-251).',
            ],
            ["Delete 204", "No body (handler/passkey.go:277)."],
            [
              "Login 200, cookie mode",
              "{user_id, email, session_id} and sets the session cookie (handler/passkey.go:208-212).",
            ],
            [
              "Login 200, bearer mode",
              'X-Auth-Type: bearer → {user_id, email, token, expires_at} (handler/passkey.go:197-205).',
            ],
            [
              "Login 200, no session service",
              "Fallback {user_id, email} (handler/passkey.go:215-218).",
            ],
            [
              "Begin 200",
              "Registration returns protocol.CredentialCreation (handler/passkey.go:107); login returns protocol.CredentialAssertion (166).",
            ],
            [
              "Cache-Control",
              "no-store on every passkey handler response (handler/passkey.go:90,112,149,171,223,256).",
            ],
          ]}
        />
        <JsonDrawer
          title="POST /auth/passkeys/register/finish"
          status={201}
          statusLabel="Created"
          data={{
            id: "3f1c2a9e-5b7d-4c1a-9f2e-8d4b6a0c1e37",
            name: "MacBook Pro",
            backup_eligible: true,
            backup_state: true,
            transports: ["internal", "hybrid"],
            created_at: "2026-12-01T10:00:00Z",
          }}
        />
        <Code
          lang="json"
          code={`// POST /auth/passkeys/login/finish (cookie mode, session service present)
{ "user_id": "...", "email": "you@example.com", "session_id": "<session hash>" }

// X-Auth-Type: bearer
{ "user_id": "...", "email": "you@example.com", "token": "<raw session id>", "expires_at": "2026-12-02T10:00:00Z" }

// no session service wired
{ "user_id": "...", "email": "you@example.com" }`}
        />
      </Section>

      <Section title="Input handling">
        <KeyTable
          rows={[
            [
              "Registration-finish body",
              "Capped at 64 KiB with http.MaxBytesReader before parsing (handler/passkey.go:125-127).",
            ],
            [
              "Login-finish body",
              "Capped at 64 KiB with http.MaxBytesReader (handler/passkey.go:175-177).",
            ],
            [
              "Login-begin body",
              "May be empty. A non-empty body is strictly decoded by the shared decodeJSON (unknown fields and trailing data rejected, 1 MiB bound); the email field is accepted and ignored (handler/passkey.go:148-167; passkey/service.go:195-207).",
            ],
            [
              "Passkey name",
              "Query parameter ?name=, limited to 128 characters (passkey/service.go:126-128).",
            ],
            [
              "DELETE /auth/passkeys/{id}",
              "The path value is parsed with uuid.Parse as the stored credential row UUID, not the raw WebAuthn credential ID (handler/passkey.go:268-272).",
            ],
          ]}
        />
      </Section>

      <Section title="Ceremony mechanics">
        <KeyTable
          rows={[
            [
              "Challenge storage",
              "Each ceremony persists a db.WebAuthnChallenge with the configured ChallengeTTL and is consumed once (passkey/service.go:326-347; consume at 133-138 and 218-223).",
            ],
            [
              "Registration exclusions",
              "Credentials the user already registered are excluded from the creation options (passkey/service.go:96-106).",
            ],
            [
              "Discoverable login",
              "The email is ignored so account existence is not leaked (passkey/service.go:193-207).",
            ],
            [
              "Sign count",
              "The stored count is updated when the authenticator count advances (passkey/service.go:283-287).",
            ],
            [
              "Clone detection",
              "A clone warning updates the count with the warning flag, emits passkey.clone_detected, calls OnPasskeyCloneDetected, and returns INVALID_CREDENTIALS (passkey/service.go:269-291).",
            ],
            [
              "Store contract",
              "db.Store.WebAuthn() db.WebAuthnStore (db/store.go:346).",
            ],
            [
              "Models",
              "db.WebAuthnCredential (db/models.go:362-377) and db.WebAuthnChallenge (db/models.go:380-388).",
            ],
            [
              "Tables",
              "webauthn_credentials / webauthn_challenges (db/gorm/models.go:482,496).",
            ],
            [
              "Migration",
              "000017_create_webauthn (up and down, plus the MySQL variants).",
            ],
          ]}
        />
      </Section>

      <Section title="Rate limits">
        <KeyTable
          rows={[
            [
              "passkey_register_ip:",
              "Register begin, IP tier (handler/passkey.go:96-99)",
            ],
            ["passkey_register_user:", "Register begin, user tier"],
            [
              "passkey_register_finish_ip:",
              "Register finish, IP tier (handler/passkey.go:118-121)",
            ],
            ["passkey_register_finish_user:", "Register finish, user tier"],
            ["passkey_list_ip:", "List, IP tier (handler/passkey.go:229-232)"],
            ["passkey_list_user:", "List, user tier"],
            [
              "passkey_delete_ip:",
              "Delete, IP tier (handler/passkey.go:262-265)",
            ],
            ["passkey_delete_user:", "Delete, user tier"],
            [
              "passkey_login_begin_ip:",
              "Login begin, shared login IP limiter (handler/passkey.go:150)",
            ],
            [
              "passkey_login_finish_ip:",
              "Login finish, shared login IP limiter (handler/passkey.go:172)",
            ],
          ]}
        />
        <Callout variant="note" title="Retry-After only on the authed steps">
          <p>
            Register, list, and delete return 429 with a{" "}
            <code className="font-mono text-[12px]">Retry-After</code> header via
            ratelimit.WriteRateLimitError (handler/passkey.go:294-311). The
            login begin/finish steps return 429 RATE_LIMIT_EXCEEDED via
            autherr.WriteJSON with no Retry-After header
            (handler/passkey.go:328-330).
          </p>
          <p>
            Each step uses its own key prefix, so completing one step does not
            consume the next step&apos;s quota (CHANGELOG.md:130).
          </p>
        </Callout>
      </Section>

      <Section title="Audit and hooks">
        <KeyTable
          rows={[
            [
              "passkey.registered",
              "Credential created (passkey/service.go:186)",
            ],
            [
              "passkey.clone_detected",
              "Authenticator clone warning (passkey/service.go:277)",
            ],
            ["passkey.login", "Assertion verified (passkey/service.go:288)"],
            [
              "passkey.deleted",
              "Credential deleted (passkey/service.go:319)",
            ],
          ]}
        />
        <p>
          Audit records carry only IP and user agent, with no metadata
          (passkey/service.go:349-368).
        </p>
        <KeyTable
          rows={[
            [
              "OnPasskeyRegistered",
              "hooks.Hooks field (hooks/hooks.go:47-50); fired at passkey/service.go:188.",
            ],
            [
              "OnPasskeyCloneDetected",
              "hooks.Hooks field; fired at passkey/service.go:279.",
            ],
            [
              "OnPasskeyLogin",
              "hooks.Hooks field; fired at passkey/service.go:290.",
            ],
            [
              "OnPasskeyDeleted",
              "hooks.Hooks field; fired at passkey/service.go:321.",
            ],
          ]}
        />
        <Callout variant="note" title="Hooks are Hooks fields, not Dispatcher methods">
          <p>
            hooks.Dispatcher has 17 On* methods (hooks/dispatcher.go:139-272)
            and none of them is a passkey hook. OnPasskeyRegistered(...) and
            the other three passkey callbacks are hooks.Hooks fields, invoked
            through Dispatch
            (passkey/service.go:389). They fire only when hookCfg is non-nil and
            the callback is non-nil (passkey/service.go:187-189,278-280,289-291,320-322).
          </p>
        </Callout>
      </Section>

      <Section title="Browser integration">
        <p>
          The page stays a server component; the snippet below is the client
          code you ship alongside it. It uses the WebAuthn JSON conversion
          helpers and keeps a fallback path because they are not universal.
        </p>
        <Code
          lang="tsx"
          filename="passkey-client.ts"
          code={`// Default CSRF cookie/header names come from config (csrf_token).
function readCsrfCookie(): string {
  const match = document.cookie.match(/(?:^|; )csrf_token=([^;]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : "";
}

// parseCreationOptionsFromJSON / parseRequestOptionsFromJSON / toJSON
// are Baseline 2025, not supported everywhere.
const canUseJsonHelpers =
  typeof PublicKeyCredential !== "undefined" &&
  typeof PublicKeyCredential.parseCreationOptionsFromJSON === "function" &&
  typeof PublicKeyCredential.parseRequestOptionsFromJSON === "function" &&
  typeof PublicKeyCredential.prototype.toJSON === "function";

export async function registerPasskey(name: string): Promise<void> {
  const begin = await fetch("/auth/passkeys/register/begin", {
    method: "POST",
    credentials: "include",
    headers: { "X-CSRF-Token": readCsrfCookie() },
  });
  if (!begin.ok) throw new Error("begin failed: " + begin.status);
  const options = await begin.json();

  if (!canUseJsonHelpers) {
    throw new Error("convert base64url fields to ArrayBuffer manually");
  }

  const publicKey = PublicKeyCredential.parseCreationOptionsFromJSON(options);
  const credential = await navigator.credentials.create({ publicKey });
  if (!(credential instanceof PublicKeyCredential)) {
    throw new Error("registration cancelled");
  }

  const finish = await fetch(
    "/auth/passkeys/register/finish?name=" + encodeURIComponent(name),
    {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": readCsrfCookie(),
      },
      body: JSON.stringify(credential.toJSON()),
    },
  );
  if (!finish.ok) throw new Error("finish failed: " + finish.status);
}

export async function loginWithPasskey(): Promise<void> {
  const begin = await fetch("/auth/passkeys/login/begin", {
    method: "POST",
    credentials: "include",
    headers: { "X-CSRF-Token": readCsrfCookie() },
  });
  if (!begin.ok) throw new Error("begin failed: " + begin.status);
  const options = await begin.json();

  if (!canUseJsonHelpers) {
    throw new Error("convert base64url fields to ArrayBuffer manually");
  }

  const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(options);
  const credential = await navigator.credentials.get({ publicKey });
  if (!(credential instanceof PublicKeyCredential)) {
    throw new Error("login cancelled");
  }

  const finish = await fetch("/auth/passkeys/login/finish", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": readCsrfCookie(),
    },
    body: JSON.stringify(credential.toJSON()),
  });
  if (!finish.ok) throw new Error("finish failed: " + finish.status);
}`}
        />
        <Callout variant="note" title="Baseline 2025, newly available">
          <p>
            These JSON helpers are Baseline 2025 features, newly available
            (checked 2026-12-17). For older browsers, keep a fallback that
            converts base64url strings to and from ArrayBuffer for every binary
            field (challenge, user.id, credential ids, attestationObject,
            clientDataJSON, authenticatorData, signature) instead of assuming
            the helpers exist.
          </p>
          <p>
            <a
              href="https://developer.mozilla.org/en-US/docs/Web/API/PublicKeyCredential/parseCreationOptionsFromJSON_static"
              className="text-emerald-300 hover:underline"
            >
              https://developer.mozilla.org/en-US/docs/Web/API/PublicKeyCredential/parseCreationOptionsFromJSON_static
            </a>
          </p>
          <p>
            <a
              href="https://developer.mozilla.org/en-US/docs/Web/API/PublicKeyCredential/toJSON"
              className="text-emerald-300 hover:underline"
            >
              https://developer.mozilla.org/en-US/docs/Web/API/PublicKeyCredential/toJSON
            </a>
          </p>
        </Callout>
      </Section>

      <Section title="Errors">
        <KeyTable
          rows={[
            [
              "400 VALIDATION_ERROR",
              "Malformed ceremony response, name longer than 128 characters, or bad credential id (passkey/service.go:127,131,216,314; handler/passkey.go:268-272).",
            ],
            [
              "401 UNAUTHENTICATED",
              "No session on an authed route (handler/passkey.go:93,115,226,259).",
            ],
            [
              "401 INVALID_CREDENTIALS",
              "Failed verification, unknown user on login, or clone detected (passkey/service.go:160,255,267,281).",
            ],
            [
              "400 INVALID_TOKEN",
              "Expired or mismatched challenge (passkey/service.go:140,143,225).",
            ],
            [
              "429 RATE_LIMIT_EXCEEDED",
              "Limiter exceeded (handler/passkey.go:329).",
            ],
          ]}
        />
        <p>HTTP status mapping: autherr/errors.go:123-137.</p>
      </Section>
    </div>
  );
}
