import type { Metadata } from "next";
import {
  Callout,
  Code,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "Hooks — go-auth",
  description:
    "Typed lifecycle hooks in go-auth 0.6.0: 21 Hooks callbacks, 17 Dispatcher methods, blocking and bounded non-blocking modes, best-effort delivery, and non-secret event metadata.",
};

export default function HooksPage() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="Hooks"
        lede="Typed lifecycle hooks in go-auth 0.6.0: 21 callback fields on Hooks, 17 On* methods on Dispatcher, blocking and bounded non-blocking modes, and best-effort delivery of non-secret event metadata."
      />

      <Section title="API surface (hooks, full reference)">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/hooks
          </code>
          . The package spans{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            hooks/hooks.go
          </code>{" "}
          (types and callback set) and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            hooks/dispatcher.go
          </code>{" "}
          (execution). <code>Hooks</code> has <strong>21</strong> callback
          fields; <code>Dispatcher</code> exposes <strong>17</strong>{" "}
          <code>On*</code> methods. Every exported declaration appears once
          below with its source location.
        </p>
        <Code
          lang="go"
          code={`// hooks/hooks.go:9
type Mode int

// hooks/hooks.go:13
ModeNonBlocking Mode = iota // zero value and default

// hooks/hooks.go:15
ModeBlocking

// hooks/hooks.go:19-26
type Event struct {
	UserID    string
	SessionID string
	Provider  string
	IP        string
	UserAgent string
	Timestamp time.Time
}

// hooks/hooks.go:29
type Func func(ctx context.Context, event Event) error

// hooks/hooks.go:32-54
type Hooks struct`}
        />
        <p>
          The 21 <code>Hooks</code> fields are all <code>Func</code>. Each row
          gives its declaration site and the event source.
        </p>
        <KeyTable
          rows={[
            ["OnSignup Func", "hooks/hooks.go:33 · successful signup (auth/service.go:187)."],
            ["OnLogin Func", "hooks/hooks.go:34 · successful login (auth/service.go:221)."],
            ["OnLoginFailed Func", "hooks/hooks.go:35 · HTTP login-failure path (handler/auth.go:329)."],
            ["OnLogout Func", "hooks/hooks.go:36 · logout (auth/service.go:234)."],
            ["OnPasswordResetRequested Func", "hooks/hooks.go:37 · reset requested (auth/service.go:403)."],
            ["OnPasswordReset Func", "hooks/hooks.go:38 · reset completed (auth/service.go:608)."],
            ["OnEmailVerified Func", "hooks/hooks.go:39 · email verified (auth/service.go:332)."],
            ["OnOAuthLogin Func", "hooks/hooks.go:40 · OAuth login (oauth/service.go:971)."],
            ["OnOAuthLinked Func", "hooks/hooks.go:41 · OAuth account linked (oauth/service.go:967)."],
            ["OnTOTPEnabled Func", "hooks/hooks.go:42 · TOTP enabled (totp/service.go:284)."],
            ["OnTOTPDisabled Func", "hooks/hooks.go:43 · TOTP disabled (totp/service.go:699)."],
            ["OnTOTPVerified Func", "hooks/hooks.go:44 · TOTP verified (totp/service.go:465,594)."],
            ["OnSessionCreated Func", "hooks/hooks.go:45 · session created (session/session.go:161)."],
            ["OnSessionInvalidated Func", "hooks/hooks.go:46 · session invalidated (session/session.go:294,312); user.Service also dispatches through Dispatch (user/service.go:137-147,204-214)."],
            ["OnPasskeyRegistered Func", "hooks/hooks.go:47 · no Dispatcher method; passkey.Service invokes it through Dispatch (passkey/service.go:188)."],
            ["OnPasskeyDeleted Func", "hooks/hooks.go:48 · no Dispatcher method; passkey.Service invokes it through Dispatch (passkey/service.go:279)."],
            ["OnPasskeyLogin Func", "hooks/hooks.go:49 · no Dispatcher method; passkey.Service invokes it through Dispatch (passkey/service.go:290)."],
            ["OnPasskeyCloneDetected Func", "hooks/hooks.go:50 · no Dispatcher method; passkey.Service invokes it through Dispatch (passkey/service.go:321)."],
            ["OnMagicLinkRequested Func", "hooks/hooks.go:51 · magic link requested (magiclink/service.go:154-160)."],
            ["OnMagicLinkVerified Func", "hooks/hooks.go:52 · magic link verified (magiclink/service.go:227-233,248-255)."],
            ["OnMagicLinkFailed Func", "hooks/hooks.go:53 · magic link failed (magiclink/service.go:352-358)."],
          ]}
        />
        <Code
          lang="go"
          code={`// hooks/dispatcher.go:18
type Dispatcher struct

// hooks/dispatcher.go:31-46
func NewDispatcher(h Hooks, mode Mode, timeout time.Duration, logger *slog.Logger) *Dispatcher

// hooks/dispatcher.go:50-99
func (d *Dispatcher) Dispatch(ctx context.Context, name string, fn Func, event Event) error

// hooks/dispatcher.go:116-136
func (d *Dispatcher) Shutdown(ctx context.Context) error`}
        />
        <p>
          The 17 <code>On*</code> methods forward to the matching{" "}
          <code>Hooks</code> field. Each has the signature{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            func (d *Dispatcher) On&lt;Name&gt;(ctx context.Context, e Event)
            error
          </code>
          .
        </p>
        <Code
          lang="go"
          code={`func (d *Dispatcher) OnSignup(ctx context.Context, e Event) error // hooks/dispatcher.go:139
func (d *Dispatcher) OnLogin(ctx context.Context, e Event) error // hooks/dispatcher.go:147
func (d *Dispatcher) OnLoginFailed(ctx context.Context, e Event) error // hooks/dispatcher.go:155
func (d *Dispatcher) OnLogout(ctx context.Context, e Event) error // hooks/dispatcher.go:163
func (d *Dispatcher) OnPasswordResetRequested(ctx context.Context, e Event) error // hooks/dispatcher.go:171
func (d *Dispatcher) OnPasswordReset(ctx context.Context, e Event) error // hooks/dispatcher.go:179
func (d *Dispatcher) OnEmailVerified(ctx context.Context, e Event) error // hooks/dispatcher.go:187
func (d *Dispatcher) OnOAuthLogin(ctx context.Context, e Event) error // hooks/dispatcher.go:195
func (d *Dispatcher) OnOAuthLinked(ctx context.Context, e Event) error // hooks/dispatcher.go:203
func (d *Dispatcher) OnTOTPEnabled(ctx context.Context, e Event) error // hooks/dispatcher.go:211
func (d *Dispatcher) OnTOTPDisabled(ctx context.Context, e Event) error // hooks/dispatcher.go:219
func (d *Dispatcher) OnTOTPVerified(ctx context.Context, e Event) error // hooks/dispatcher.go:227
func (d *Dispatcher) OnSessionCreated(ctx context.Context, e Event) error // hooks/dispatcher.go:235
func (d *Dispatcher) OnSessionInvalidated(ctx context.Context, e Event) error // hooks/dispatcher.go:243
func (d *Dispatcher) OnMagicLinkRequested(ctx context.Context, e Event) error // hooks/dispatcher.go:251
func (d *Dispatcher) OnMagicLinkVerified(ctx context.Context, e Event) error // hooks/dispatcher.go:259
func (d *Dispatcher) OnMagicLinkFailed(ctx context.Context, e Event) error // hooks/dispatcher.go:267`}
        />
        <p>
          <strong className="text-zinc-200">Sentinel errors:</strong> the
          package exports none at v0.6.0. There is also no hooks config
          struct: mode and timeout are constructor arguments to{" "}
          <code>NewDispatcher</code> (hooks/dispatcher.go:31-46).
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
      </Section>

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

      <Section title="Modes">
        <KeyTable
          rows={[
            ["ModeNonBlocking (zero value, default)", "hooks/hooks.go:13 · queues onto the bounded pool; the auth path does not wait for the hook."],
            ["ModeBlocking", "hooks/hooks.go:15 · runs synchronously in the caller goroutine and returns the hook error."],
          ]}
        />
        <p>
          The modes are defined at hooks/hooks.go:8-16 and wired with{" "}
          <code>goauth.WithHooks(h)</code> and{" "}
          <code>goauth.WithHookMode(m)</code> (goauth.go:131-143).
        </p>
        <Code
          lang="go"
          code={`auth, err := goauth.NewWithStore(store, cfg,
	goauth.WithHooks(h),
	goauth.WithHookMode(hooks.ModeNonBlocking), // default; ModeBlocking surfaces hook errors
)`}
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

      <Section title="Wiring">
        <Code
          lang="go"
          filename="main.go"
          code={`package main

import (
	"context"
	"log/slog"

	goauth "github.com/kaiizer777/go-auth"
	"github.com/kaiizer777/go-auth/hooks"
)

func main() {
	h := hooks.Hooks{
		OnLogin: func(ctx context.Context, e hooks.Event) error {
			slog.InfoContext(ctx, "login", "user_id", e.UserID, "provider", e.Provider)
			return nil
		},
		OnLoginFailed: func(ctx context.Context, e hooks.Event) error {
			slog.WarnContext(ctx, "login failed", "ip", e.IP)
			return nil
		},
		OnSessionCreated: func(ctx context.Context, e hooks.Event) error {
			slog.InfoContext(ctx, "session created", "session_id", e.SessionID)
			return nil
		},
	}

	auth, err := goauth.NewWithStore(store, cfg,
		goauth.WithHooks(h),
		goauth.WithHookMode(hooks.ModeNonBlocking),
	)
	if err != nil {
		slog.Error("goauth init failed", "err", err)
		return
	}
	defer auth.Close()
}`}
        />
        <p>
          The root passes the same dispatcher to the services that emit events,
          not only to the HTTP handler.
        </p>
        <KeyTable
          rows={[
            ["passkey.NewService", "goauth.go:495."],
            ["user.NewService", "goauth.go:488."],
            ["magiclink.Dependencies", "goauth.go:700 (HookDispatcher field)."],
            ["handler.WithHookDispatcher", "goauth.go:661."],
          ]}
        />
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
