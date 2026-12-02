import Link from "next/link";
import { Callout, Code, KeyTable, PageHeader, Section } from "@/components";

export default function Quickstart() {
  return (
    <div>
      <PageHeader
        kicker="Getting Started"
        title="Quickstart"
        lede="Install the library, configure it, mount the handler, and make your first signup request."
      />
      <Section title="Install">
        <Code
          code={`go get github.com/kaiizer777/go-auth
go get github.com/kaiizer777/go-auth/db/gorm`}
          lang="sh"
        />
      </Section>
      <Section title="Minimal setup">
        <Code
          code={`cfg := config.DefaultConfig()
cfg.BaseURL = "https://app.example.com"
cfg.SendVerificationEmail = func(ctx context.Context, p email.VerificationEmailPayload) error {
    // deliver p.URL to p.To with your mail provider
    return nil
}

gormDB, err := gormstore.Connect(cfg)
if err != nil {
    log.Fatal(err)
}
auth, err := goauth.NewWithStore(gormstore.New(gormDB), cfg)
if err != nil {
    log.Fatal(err)
}
defer auth.Close()
http.ListenAndServe(":8080", auth.Handler)`}
        />
      </Section>
      <Section title="First requests">
        <KeyTable
          rows={[
            ["POST /auth/signup", "Create an account; verification email is dispatched asynchronously."],
            ["POST /auth/verify", "Consume the single-use verification token."],
            ["POST /auth/login", "Authenticate; receives a session cookie or bearer token."],
            ["GET /auth/csrf", "Fetch a CSRF token before any state-changing call."],
          ]}
        />
        <Code
          tabs={[
            {
              label: "Shell",
              lang: "sh",
              code: `curl -s -X POST localhost:8080/auth/signup \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"you@example.com","password":"correct horse staple long enough"}'`,
            },
            {
              label: "Go",
              code: `// Signup dispatches the verification email off the request path.
if err := svc.SignUp(ctx, "you@example.com", "correct horse staple long enough"); err != nil {
    errors.WriteHTTP(w, err) // INVALID_EMAIL, PASSWORD_TOO_* → 400
    return
}`,
            },
          ]}
        />
      </Section>
      <Section title="When it fails">
        <p>
          Missing mailer hooks surface EMAIL_HOOK_NIL at dispatch; an invalid
          BaseURL fails config validation before serving. Error shapes are
          stable — see{" "}
          <Link href="/docs/errors" className="text-emerald-300 hover:underline">
            error handling
          </Link>
          .
        </p>
        <Callout variant="warning" title="Nil hooks fail loudly">
          <p>
            Leave SendVerificationEmail unset and signup-related dispatch
            returns EMAIL_HOOK_NIL instead of silently dropping the email.
            Wire a real provider — even a logging stub in development — before
            exposing signup.
          </p>
        </Callout>
      </Section>
      <Section title="Next">
        <p>
          Tune every knob on the{" "}
          <Link href="/docs/configuration" className="text-emerald-300 hover:underline">
            configuration page
          </Link>
          , then walk the full lifecycle on{" "}
          <Link href="/docs/core-auth" className="text-emerald-300 hover:underline">
            core auth
          </Link>
          .
        </p>
      </Section>
    </div>
  );
}
