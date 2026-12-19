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
          code={`go get github.com/kaiizer777/go-auth@v0.7.0
go get github.com/kaiizer777/go-auth/db/gorm@v0.7.0`}
          lang="sh"
        />
      </Section>
      <Section title="Minimal setup">
        <Code
          code={`cfg := config.DefaultConfig()
cfg.DatabaseURL = os.Getenv("DATABASE_URL")
cfg.BaseURL = "https://app.example.com"
cfg.EmailHooks.SendVerificationEmail = func(ctx context.Context, recipient, token string) error {
    // deliver token to recipient with your mail provider
    return nil
}

gormDB, err := gormstore.Connect(cfg)
if err != nil {
    log.Fatal(err)
}
store, err := gormstore.New(gormDB)
if err != nil {
    log.Fatal(err)
}
auth, err := goauth.NewWithStore(store, cfg)
if err != nil {
    log.Fatal(err)
}
defer auth.Close()
http.ListenAndServe(":8080", auth.Handler())`}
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
              code: `curl -s -c cookies.txt localhost:8080/auth/csrf
curl -s -b cookies.txt -X POST localhost:8080/auth/signup \\
  -H 'Content-Type: application/json' \\
  -H 'X-CSRF-Token: <token-from-csrf-response>' \\
  -d '{"email":"you@example.com","password":"correct horse staple long enough"}'`,
            },
            {
              label: "Go",
              code: `// Signup dispatches the verification email off the request path and
// returns the created profile view.
if _, err := svc.Signup(ctx, auth.SignupRequest{Email: "you@example.com", Password: "correct horse staple long enough"}); err != nil {
    autherr.WriteJSON(w, err) // e.g. autherr.CodeInvalidEmail → 400
    return
}`,
            },
          ]}
        />
      </Section>
      <Section title="When it fails">
        <p>
          Nil hooks on <code>EmailDispatcher</code> (constructed via{" "}
          <code>email.NewAsyncDispatcher</code>) return the{" "}
          <code>EMAIL_HOOK_NIL</code> error to the caller (logged) instead of
          returning nothing; an
          invalid BaseURL fails config validation (autherr.CodeInvalidConfig)
          before serving. Error shapes are stable — see{" "}
          <Link href="/docs/errors" className="text-emerald-300 hover:underline">
            error handling
          </Link>
          .
        </p>
        <Callout variant="warning" title="Nil hooks log and skip dispatch">
          <p>
            Leave SendVerificationEmail unset and signup-related dispatch
            returns the EMAIL_HOOK_NIL error to the caller (logged) instead of
            delivering mail. Wire a real provider — even a logging stub in
            development — before exposing signup.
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
