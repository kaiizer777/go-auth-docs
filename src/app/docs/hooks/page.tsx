import type { Metadata } from "next";
import Link from "next/link";
import {
  Code,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "Hooks: Overview & Usage — go-auth",
  description:
    "How to wire go-auth lifecycle hooks: the two execution modes, the dispatcher, and where the full Hooks reference lives.",
};

export default function HooksPage() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="Overview & Usage"
        lede="Typed lifecycle hooks in go-auth 0.6.0: 21 callback fields on Hooks, 17 On* methods on Dispatcher, blocking and bounded non-blocking modes, and best-effort delivery of non-secret event metadata."
      />

      <Section title="Overview">
        <p>
          The <code>hooks</code> package is{" "}
          <code>github.com/kaiizer777/go-auth/hooks</code>. It defines the
          types and the callback set in <code>hooks/hooks.go</code> and runs
          them in <code>hooks/dispatcher.go</code>: <strong>21</strong>{" "}
          callback fields on <code>Hooks</code>, exposed as{" "}
          <strong>17</strong> <code>On*</code> methods on{" "}
          <code>Dispatcher</code>.
        </p>
        <p>
          <code>Event</code> carries non-secret metadata only:{" "}
          <code>UserID</code>, <code>SessionID</code>, <code>Provider</code>,{" "}
          <code>IP</code>, <code>UserAgent</code> and <code>Timestamp</code>. In
          the default non-blocking mode delivery is best-effort, so hooks are
          telemetry: use <code>audit.Service</code> for the durable audit path.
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
          not only to the HTTP handler: <code>passkey.NewService</code>,{" "}
          <code>user.NewService</code>, <code>magiclink.Dependencies</code> and{" "}
          <code>handler.WithHookDispatcher</code> each receive it. Exact
          injection sites are in the{" "}
          <Link href="/docs/hooks/reference#handler-and-root-wiring">
            Hooks Reference
          </Link>
          .
        </p>
      </Section>

      <Section title="Where detail lives">
        <p>
          The Hooks Reference holds the exhaustive detail:{" "}
          <Link href="/docs/hooks/reference#api-surface-hooks-full-reference">
            API surface
          </Link>
          ,{" "}
          <Link href="/docs/hooks/reference#event-and-callback-types">
            event and callback types
          </Link>
          ,{" "}
          <Link href="/docs/hooks/reference#handler-and-root-wiring">
            handler and root wiring
          </Link>
          ,{" "}
          <Link href="/docs/hooks/reference#dispatcher-behavior">
            dispatcher behavior
          </Link>
          ,{" "}
          <Link href="/docs/hooks/reference#error-semantics">
            error semantics
          </Link>{" "}
          and <Link href="/docs/hooks/reference#security">security</Link>. For
          durable security entries, see{" "}
          <Link href="/docs/audit-logs">audit logs</Link>.
        </p>
      </Section>
    </div>
  );
}
