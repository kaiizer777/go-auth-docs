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
          code={`type SendVerificationEmailFunc func(ctx context.Context, p VerificationEmailPayload) error\ntype SendPasswordResetEmailFunc func(ctx context.Context, p PasswordResetEmailPayload) error`}
        />
        <p>
          Payloads carry UserID, To, Token, URL, and ExpiresAt. URLs are built
          from your BaseURL:{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            {"{BaseURL}/auth/verify/email?token={token}"}
          </code>{" "}
          and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            {"{BaseURL}/auth/password/reset?token={token}"}
          </code>
          .
        </p>
      </Section>
      <Section title="Wiring the hooks">
        <Code
          code={`cfg.BaseURL = "https://app.example.com"
cfg.SendVerificationEmail = func(ctx context.Context, p email.VerificationEmailPayload) error {
    // p.To, p.Token, p.URL ({BaseURL}/auth/verify/email?token=...), p.ExpiresAt
    return mailer.Send(p.To, "Verify your email", p.URL)
}
// AsyncDispatcher bounds delivery at EmailDispatchTimeout (10s)
// with panic recovery; nil hooks surface EMAIL_HOOK_NIL.`}
        />
      </Section>
      <Section title="Reset hook and shutdown">
        <Code
          code={`cfg.SendPasswordResetEmail = func(ctx context.Context, p email.PasswordResetEmailPayload) error {
    // p.To, p.Token, p.URL ({BaseURL}/auth/password/reset?token=...), p.ExpiresAt
    // Never log p.Token or p.URL: zero-leak logs are enforced by test.
    return mailer.Send(p.To, "Reset your password", p.URL)
}

// AsyncDispatcher bounds delivery at EmailDispatchTimeout (10s) with
// panic recovery; nil hooks surface EMAIL_HOOK_NIL. Shut down cleanly:
// disp.Shutdown(ctx) drains in-flight sends before process exit.`}
        />
      </Section>
      <Section title="Dispatcher behavior">
        <KeyTable
          rows={[
            ["AsyncEmailDispatch (true)", "Non-blocking send off the request path."],
            ["EmailDispatchTimeout (10s)", "Execution bound on background delivery."],
            ["Decoupled context", "context.WithoutCancel so delivery survives request scope."],
            ["Zero-leak logs", "Tokens, URLs, and addresses never enter slog output."],
          ]}
        />
      </Section>
    </div>
  );
}
