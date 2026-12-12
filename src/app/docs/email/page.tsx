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
          code={`type EmailDispatcher interface {
    DispatchVerification(ctx context.Context, p email.VerificationEmailPayload) error
    DispatchPasswordReset(ctx context.Context, p email.PasswordResetEmailPayload) error
}

type SendVerificationEmailFunc func(ctx context.Context, p VerificationEmailPayload) error
type SendPasswordResetEmailFunc func(ctx context.Context, p PasswordResetEmailPayload) error`}
        />
        <p>
          <code className="font-mono text-[13px] text-zinc-200">email.NewAsyncDispatcher</code>{" "}
          implements{" "}
          <code className="font-mono text-[13px] text-zinc-200">auth.EmailDispatcher</code>{" "}
          and is passed directly to{" "}
          <code className="font-mono text-[13px] text-zinc-200">auth.NewWithStore(cfg, store, dispatcher)</code>
          . Payloads carry UserID, To, Token, URL, and ExpiresAt. Token links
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
          code={`disp := email.NewAsyncDispatcher(email.DispatcherConfig{
    BaseURL:              "https://app.example.com",
    EmailDispatchTimeout: 10 * time.Second,
    SendVerificationEmail: func(ctx context.Context, p email.VerificationEmailPayload) error {
        // p.To, p.Token, p.URL ({BaseURL}/auth/verify/email#token=...), p.ExpiresAt
        return mailer.Send(p.To, "Verify your email", p.URL)
    },
}, logger)

authSvc, err := auth.NewWithStore(cfg, store, disp)
if err != nil {
    log.Fatal(err)
}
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
      </Section>
    </div>
  );
}
