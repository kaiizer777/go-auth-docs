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
  title: "Hooks Reference — go-auth",
  description:
    "Every Hooks callback, Dispatcher method, mode, and error semantic in go-auth 0.6.0.",
};

export default function HooksReferencePage() {
  return (
    <div>
      <PageHeader
        kicker="Guides · Hooks"
        title="Hooks Reference"
        lede="Every exported hooks declaration with its source location: the 21 Hooks callbacks, the 17 Dispatcher On* methods, both modes, dispatcher bounds, error semantics, and the security rules for hook side effects."
      />

      <Callout variant="info" title="Go API reference">
        <p>
          The full <code>hooks</code> package surface now lives in{" "}
          <Link href="/docs/api-reference/core#hooks-lifecycle-dispatcher">
            API: Core &amp; Config
          </Link>
          .
        </p>
      </Callout>

      <Section title="Event and callback types">
        <Code
          lang="go"
          code={`// hooks/hooks.go:19-26
type Event struct {
	UserID    string
	SessionID string
	Provider  string
	IP        string
	UserAgent string
	Timestamp time.Time
}

// hooks/hooks.go:29
type Func func(ctx context.Context, event Event) error`}
        />
        <KeyTable
          rows={[
            ["UserID", "hooks/hooks.go:20 · authenticated user, empty when no user was resolved (for example a failed login)."],
            ["SessionID", "hooks/hooks.go:21 · session involved in the event, when one exists."],
            ["Provider", "hooks/hooks.go:22 · OAuth provider or auth-method label when the source supplies one."],
            ["IP", "hooks/hooks.go:23 · client IP resolved by the caller."],
            ["UserAgent", "hooks/hooks.go:24 · request user agent."],
            ["Timestamp", "hooks/hooks.go:25 · time.Time; Dispatch fills time.Now().UTC() when it is zero (hooks/dispatcher.go:54-56)."],
          ]}
        />
        <p>
          The context is a separate argument, not an <code>Event</code> field.{" "}
          <code>Event</code> carries metadata only: it has no token, password,
          or secret field (hooks/hooks.go:18-26).
        </p>
      </Section>

      <Section title="Handler and root wiring">
        <p>
          The hooks package owns no HTTP routes. The handler receives the
          dispatcher, and the root constructs it from the options.
        </p>
        <KeyTable
          rows={[
            ["handler.WithHookDispatcher(d *hooks.Dispatcher) Option", "handler/handler.go:95 · injects the dispatcher used by the HTTP login-failure path (handler/auth.go:329)."],
            ["goauth.WithHooks(h hooks.Hooks) Option", "goauth.go:132 · registers the callback set."],
            ["goauth.WithHookMode(m hooks.Mode) Option", "goauth.go:139 · selects blocking or non-blocking execution."],
            ["Root construction", "goauth.go:440 · hooks.NewDispatcher(o.hooks, o.hookMode, 0, slog.Default()); timeout 0 falls back to 5s."],
            ["Auth.Close", "goauth.go:802-805 · drains the dispatcher with Shutdown under a 5s context."],
          ]}
        />
        <p>
          Every event has a concrete source. The table maps each service to the
          callbacks it dispatches.
        </p>
        <KeyTable
          rows={[
            ["auth.Service", "OnSignup auth/service.go:187; OnLogin 221; OnLogout 234; OnEmailVerified 332; OnPasswordResetRequested 403; OnPasswordReset 608."],
            ["HTTP login-failure path", "OnLoginFailed handler/auth.go:329."],
            ["oauth.Service", "OnOAuthLinked oauth/service.go:967; OnOAuthLogin 971."],
            ["totp.Service", "OnTOTPEnabled totp/service.go:284; OnTOTPVerified 465 and 594; OnTOTPDisabled 699."],
            ["session.Service", "OnSessionCreated session/session.go:161; OnSessionInvalidated 294 and 312."],
            ["passkey.Service", "OnPasskeyRegistered/Deleted/Login/CloneDetected through Dispatch (passkey/service.go:188,279,290,321; helper 370-396)."],
            ["magiclink.Service", "OnMagicLinkRequested magiclink/service.go:154-160; OnMagicLinkVerified 227-233,248-255; OnMagicLinkFailed 352-358."],
            ["user.Service", "OnSessionInvalidated through Dispatch (user/service.go:137-147,204-214)."],
          ]}
        />
        <KeyTable
          rows={[
            ["passkey.NewService", "goauth.go:495."],
            ["user.NewService", "goauth.go:488."],
            ["magiclink.Dependencies", "goauth.go:700 (HookDispatcher field)."],
            ["handler.WithHookDispatcher", "goauth.go:661."],
          ]}
        />
      </Section>

      <Section title="Dispatcher behavior">
        <KeyTable
          rows={[
            ["NewDispatcher nil logger", "Falls back to slog.Default() (hooks/dispatcher.go:32-34)."],
            ["NewDispatcher timeout <= 0", "Uses the 5s default (hooks/dispatcher.go:35-37)."],
            ["Bounded non-blocking pool", "128 in-flight hooks, 256 pending, 5s default timeout (hooks/dispatcher.go:11-15)."],
            ["Overflow", "A full pending queue logs a warning and drops the hook; Dispatch returns nil (hooks/dispatcher.go:76-82)."],
            ["Panic recovery", "Logs \"hook panicked\" and returns an error (hooks/dispatcher.go:101-107)."],
            ["Detached context", "context.WithTimeout(context.WithoutCancel(baseCtx), d.timeout), so a hook can finish after the request is gone (hooks/dispatcher.go:94)."],
            ["Shutdown(ctx)", "Marks the dispatcher closed, waits for in-flight hooks, and returns ctx.Err() if the context expires first (hooks/dispatcher.go:116-136)."],
            ["Closed dispatcher", "New dispatches are ignored with a warning and return nil (hooks/dispatcher.go:58-66,69-74)."],
            ["Nil safety", "Dispatch returns nil for a nil dispatcher or nil callback (hooks/dispatcher.go:51); each On* method checks d != nil."],
          ]}
        />
        <p>
          In non-blocking mode a dispatch first takes a pending slot, then a
          goroutine takes an in-flight slot before running the callback. The two
          bounds keep a slow hook from growing memory without limit.
        </p>
      </Section>

      <Section title="Error semantics">
        <KeyTable
          rows={[
            ["Non-blocking dispatch", "Always returns nil to the auth path; hook errors are logged (hooks/dispatcher.go:58-99,108-111)."],
            ["Blocking dispatch", "Returns the hook error to the caller (hooks/dispatcher.go:58-66,108-111)."],
            ["Panicking hook", "Recovered and converted to an error; blocking mode returns it to the caller (hooks/dispatcher.go:101-107)."],
            ["Shutdown with expired context", "Returns ctx.Err() when in-flight hooks do not finish in time (hooks/dispatcher.go:116-136)."],
          ]}
        />
        <Callout variant="warning" title="Best-effort, not an audit trail">
          <p>
            Hooks are telemetry side effects. In non-blocking mode an overflow
            is dropped and delivery is not guaranteed. Use{" "}
            <code>audit.Service</code> for durable security entries.
          </p>
        </Callout>
      </Section>

      <Section title="Security">
        <KeyTable
          rows={[
            ["No secrets in Event", "UserID, SessionID, Provider, IP, UserAgent, and Timestamp only (hooks/hooks.go:18-26)."],
            ["Handler logging", "Do not log tokens or passwords from hook handlers; Event has no secret fields, but handlers can add their own logging."],
            ["Idempotency", "Non-blocking hooks must be idempotent because overflow is dropped and delivery is not guaranteed."],
            ["Detached context", "Hooks run on a detached context with a timeout; do not assume request cancellation stops them (hooks/dispatcher.go:94)."],
          ]}
        />
        <Callout variant="security" title="Treat hook side effects as untrusted">
          <p>
            A hook can panic, block, or outlive the request. Bound its work,
            make it idempotent, and never put credentials in the event or logs.
          </p>
        </Callout>
      </Section>
    </div>
  );
}
