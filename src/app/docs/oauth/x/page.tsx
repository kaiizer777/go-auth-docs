import {
  Callout,
  Code,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export default function XOAuthPage() {
  return (
    <div>
      <PageHeader
        kicker="OAuth 2.0 · Provider"
        title="X (Twitter)"
        lede="OAuth 2.0 Authorization Code + PKCE S256 with RFC 6749 §2.3.1 HTTP Basic client auth, refresh-token rotation, rate-limit clamping, and subject-only linking."
      />

      <Section title="Console setup & endpoints">
        <p>
          Create an OAuth 2.0 App in the X Developer Portal (Web App, Automated
          App, or Bot) and register your exact callback URL.
        </p>
        <KeyTable
          rows={[
            ["Authorization URL", "https://twitter.com/i/oauth2/authorize"],
            ["Token URL", "https://api.twitter.com/2/oauth2/token"],
            ["UserInfo URL", "https://api.twitter.com/2/users/me"],
            ["Default scopes", "tweet.read users.read offline.access (both users.read and tweet.read required for /2/users/me)"],
          ]}
        />
        <p>
          The canonical callback endpoint is{" "}
          <code>GET /auth/oauth/x/callback</code>. In 0.6.0 it is the only
          callback route: the /api/auth aliases were removed, and
          /api/auth/oauth/x/callback now returns{" "}
          <code>404 NOT_FOUND</code>.
        </p>
      </Section>

      <Section title="Configuration (config.XConfig)">
        <KeyTable
          rows={[
            ["ClientID", "X OAuth 2.0 Client ID."],
            ["ClientSecret", "X OAuth 2.0 Client Secret (redacted via slog.LogValuer)."],
            ["RedirectURI", "Exact registered callback URL (/auth/oauth/x/callback)."],
            ["Scopes", "Optional override; defaults to tweet.read, users.read, offline.access."],
            ["Enabled", "Optional *bool; absent means enabled."],
          ]}
        />
      </Section>

      <Section title="Security & edge cases">
        <Callout variant="warning" title="Subject-only identity: requires ?link=true">
          <p>
            X does not return a verified email address on <code>/2/users/me</code>{" "}
            (<code>Email: &quot;&quot;</code>, <code>EmailVerified: false</code>).
            Standalone sign-up fails closed with{" "}
            <code>400 OAUTH_EMAIL_REQUIRED</code> unless the user already has a
            linked X identity or initiates the flow with <code>?link=true</code>{" "}
            on an active authenticated session.
          </p>
        </Callout>
        <Callout variant="info" title="HTTP Basic auth, refresh rotation & 429 clamping">
          <p>
            Token exchanges use HTTP Basic authentication per RFC 6749 §2.3.1
            (<code>client_id</code> is omitted from the form body). The adapter
            implements <code>TokenRefresher</code> with refresh-token rotation,
            maps <code>invalid_grant</code> to <code>ErrOAuthGrantRejected</code>,
            parses RFC 7807 <code>application/problem+json</code> errors, and
            clamps <code>429 RateLimitError</code> (<code>Retry-After</code> /{" "}
            <code>x-rate-limit-reset</code>) to <code>[1s, 24h]</code>.
          </p>
        </Callout>
      </Section>

      <Section title="User payload">
        <JsonDrawer
          title="X /2/users/me response"
          status={200}
          statusLabel="JSON"
          data={{
            data: {
              id: "2244994945",
              name: "X Developers",
              username: "XDevelopers",
            },
          }}
        />
      </Section>

      <Section title="Integration">
        <Code
          syncKey="oauth-stack"
          tabs={[
            {
              label: "Go",
              lang: "go",
              code: `package main

import (
	"os"

	"github.com/kaiizer777/go-auth/config"
	"github.com/kaiizer777/go-auth/oauth"
)

func registerX(registry *oauth.ProviderRegistry) error {
	provider := oauth.NewXProvider(config.XConfig{
		ClientID:     os.Getenv("X_CLIENT_ID"),
		ClientSecret: os.Getenv("X_CLIENT_SECRET"),
		RedirectURI:  "https://app.example.com/auth/oauth/x/callback",
	})
	return registry.Register(provider)
}`,
            },
            {
              label: "React (.tsx)",
              lang: "tsx",
              filename: "LinkXButton.tsx",
              code: `export function LinkXButton() {
  function handleLink() {
    // Pass link=true while the user has an active session so X can link without email
    const params = new URLSearchParams({
      redirect_url: "/settings/connections",
      link: "true",
    });
    window.location.assign(\`/auth/oauth/x?\${params.toString()}\`);
  }

  return (
    <button type="button" onClick={handleLink}>
      Link X account
    </button>
  );
}`,
            },
          ]}
        />
      </Section>
    </div>
  );
}
