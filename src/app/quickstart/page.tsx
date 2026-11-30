import { Code, KeyTable, PageHeader, Section } from "@/components";

export default function Quickstart() {
  return (
    <div>
      <PageHeader
        kicker="Getting started"
        title="Quickstart"
        lede="Install the library, configure it, mount the handler, and make your first signup request."
      />
      <Section title="Install">
        <Code code={`go get github.com/kaiizer777/go-auth`} />
      </Section>
      <Section title="Minimal setup">
        <Code
          code={`cfg := config.DefaultConfig()\ncfg.BaseURL = "https://app.example.com"\ncfg.SendVerificationEmail = func(ctx context.Context, p email.VerificationEmailPayload) error {\n    // deliver p.URL to p.To with your mail provider\n    return nil\n}\n\nauth, err := goauth.New(cfg)\nif err != nil {\n    log.Fatal(err)\n}\nhttp.ListenAndServe(":8080", auth.Handler())`}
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
      </Section>
    </div>
  );
}
