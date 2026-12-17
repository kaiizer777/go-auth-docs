import type { Metadata } from "next";
import {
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
    </div>
  );
}
