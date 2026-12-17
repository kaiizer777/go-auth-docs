import Link from "next/link";
import { Code, KeyTable, PageHeader, Section } from "@/components";

export default function Email() {
  return (
    <div>
      <PageHeader
        kicker="Concepts"
        title="Email hooks"
        lede="The library never sends email itself. Host apps supply delivery callbacks; dispatch is async, bounded, and panic-safe."
      />
      <Section title="Callbacks">
        <Code
          code={`type Dispatcher interface {
    DispatchVerification(ctx context.Context, p email.VerificationEmailPayload) error
    DispatchPasswordReset(ctx context.Context, p email.PasswordResetEmailPayload) error
    DispatchMagicLink(ctx context.Context, p email.MagicLinkEmailPayload) error
    Shutdown(ctx context.Context) error
}

type SendVerificationEmailFunc func(ctx context.Context, p VerificationEmailPayload) error
type SendPasswordResetEmailFunc func(ctx context.Context, p PasswordResetEmailPayload) error
type SendMagicLinkEmailFunc func(ctx context.Context, p MagicLinkEmailPayload) error`}
        />
        <p>
          <code className="font-mono text-[13px] text-zinc-200">email.NewAsyncDispatcher</code>{" "}
          implements{" "}
          <code className="font-mono text-[13px] text-zinc-200">email.Dispatcher</code>.
          Configure the three send callbacks on{" "}
          <code className="font-mono text-[13px] text-zinc-200">cfg.EmailHooks</code>{" "}
          (
          <code className="font-mono text-[13px] text-zinc-200">
            {"email.Hooks{SendVerificationEmail, SendPasswordResetEmail, SendMagicLinkEmail}"}
          </code>
          ) and build the root with{" "}
          <code className="font-mono text-[13px] text-zinc-200">goauth.NewWithStore(store, cfg, ...)</code>;
          the dispatcher is exposed by{" "}
          <code className="font-mono text-[13px] text-zinc-200">authSvc.EmailDispatcher()</code>.
          The core{" "}
          <code className="font-mono text-[13px] text-zinc-200">auth</code>{" "}
          subpackage constructor remains available with its{" "}
          <code className="font-mono text-[13px] text-zinc-200">(cfg, store, dispatcher)</code>{" "}
          argument order for services constructed directly. Payloads carry UserID, To, Token, URL, and ExpiresAt. Token links
          carry the token in the URL fragment — never the query string — and
          the bundled{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth/email-link.js</code>{" "}
          completes the exchange:{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            {"{BaseURL}/auth/verify/email#token={token}"}
          </code>{" "}
          and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            {"{BaseURL}/auth/password/reset#token={token}"}
          </code>
          . Pre-upgrade query-param links are no longer read; tokens expire
          within their lifetime (default 30 minutes).
        </p>
      </Section>
      <Section title="Wiring the hooks">
        <Code
          code={`const baseURL = "https://app.example.com"

// Simple callbacks for the root: the payload is built for you.
cfg.EmailHooks = email.Hooks{
    SendVerificationEmail: func(ctx context.Context, recipient, token string) error {
        return mailer.Send(recipient, "Verify your email",
            email.BuildVerificationURL(baseURL, token))
    },
    SendPasswordResetEmail: func(ctx context.Context, recipient, token string) error {
        return mailer.Send(recipient, "Reset your password",
            email.BuildResetURL(baseURL, token))
    },
    SendMagicLinkEmail: func(ctx context.Context, recipient, token string) error {
        return mailer.Send(recipient, "Sign in to your account",
            email.BuildMagicLinkURL(baseURL, token))
    },
}

authSvc, err := goauth.NewWithStore(store, cfg)
if err != nil {
    log.Fatal(err)
}
defer authSvc.Close() // drains the email dispatcher on shutdown

// Standalone dispatcher form for services constructed directly
// (for example magiclink.Dependencies.EmailDispatcher):
disp := email.NewAsyncDispatcher(email.DispatcherConfig{
    BaseURL:              baseURL,
    EmailDispatchTimeout: 10 * time.Second,
    SendMagicLinkEmail: func(ctx context.Context, p email.MagicLinkEmailPayload) error {
        // p.To, p.Token, p.URL ({BaseURL}/auth/magic-link/verify#token=...), p.ExpiresAt
        return mailer.Send(p.To, "Sign in to your account", p.URL)
    },
}, logger)
defer disp.Shutdown(ctx)

// AsyncDispatcher bounds delivery at EmailDispatchTimeout (10s)
// with panic recovery; nil hooks log an error instead of dropping mail silently.`}
        />
      </Section>
      <Section title="Reset hook and shutdown">
        <Code
          code={`SendPasswordResetEmail: func(ctx context.Context, p email.PasswordResetEmailPayload) error {
    // p.To, p.Token, p.URL ({BaseURL}/auth/password/reset#token=...), p.ExpiresAt
    // Never log p.Token or p.URL: zero-leak logs are enforced by test.
    return mailer.Send(p.To, "Reset your password", p.URL)
}

// AsyncDispatcher bounds delivery at EmailDispatchTimeout (10s) with
// panic recovery. Shut down cleanly:
// disp.Shutdown(ctx) drains in-flight sends before process exit.`}
        />
      </Section>
      <Section title="Dispatcher behavior">
        <KeyTable
          rows={[
            ["AsyncEmailDispatch (true)", "Non-blocking send off the request path."],
            ["Semaphore bound (128)", "Concurrent in-flight dispatches are bounded by emailDispatchSemaphoreSize = 128."],
            ["Pending queue (256)", "Non-blocking pending queue bounded by emailDispatchPendingSize = 256."],
            ["Overflow drop", "Full pending queue returns the EMAIL_DISPATCH_FAILED error (autherr.CodeEmailDispatchFailed) to the caller; the HTTP layer still answers generic success."],
            ["Pending waiter timeout", "Queued waiters wait up to EmailDispatchTimeout (default 10s), then return the EMAIL_DISPATCH_TIMEOUT error (autherr.CodeEmailDispatchTimeout) to the caller instead of being silently dropped."],
            ["EmailDispatchTimeout (10s)", "Execution bound on background delivery."],
            ["Decoupled context", "context.WithoutCancel so delivery survives request scope."],
            ["Zero-leak logs", "Tokens, URLs, and addresses never enter slog output."],
          ]}
        />
        <p>
          A magic-link dispatch failure is swallowed by the magic link service
          (the caller still gets the generic 200, with only a safe code logged),
          while verification and reset dispatch failures surface to their
          callers.
        </p>
        <p>
          Claimed-address uniqueness and dispatch guarantees:{" "}
          <Link
            href="/docs/email-claims"
            className="text-emerald-300 hover:underline"
          >
            Email dispatch &amp; claims
          </Link>
          .
        </p>
      </Section>
    </div>
  );
}
