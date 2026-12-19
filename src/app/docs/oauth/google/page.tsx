import {
  Callout,
  Code,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export default function GoogleOAuthPage() {
  return (
    <div>
      <PageHeader
        kicker="OAuth 2.0 · Provider"
        title="Google"
        lede="OpenID Connect authorization code flow with PKCE S256, offline access, account selection prompt, and strict email_verified enforcement."
      />

      <Section title="Console setup & endpoints">
        <p>
          Create an OAuth 2.0 Web Application client in Google Cloud Console
          and register your exact callback URL under Authorized redirect URIs.
        </p>
        <KeyTable
          rows={[
            ["Authorization URL", "https://accounts.google.com/o/oauth2/v2/auth"],
            ["Token URL", "https://oauth2.googleapis.com/token"],
            ["UserInfo URL", "https://openidconnect.googleapis.com/v1/userinfo"],
            ["Default scopes", "openid email profile"],
            ["Auth parameters", "access_type=offline, prompt=select_account"],
          ]}
        />
        <p>
          The canonical callback endpoint is{" "}
          <code>GET /auth/oauth/google/callback</code>. In 0.6.0 it is the
          only callback route: the /api/auth aliases were removed, and
          /api/auth/oauth/google/callback now returns{" "}
          <code>404 NOT_FOUND</code>.
        </p>
      </Section>

      <Section title="Configuration">
        <KeyTable
          rows={[
            ["ClientID", "Google OAuth 2.0 client ID from Google Cloud Console."],
            ["ClientSecret", "Google OAuth 2.0 client secret (json:\"-\" and redacted via slog.LogValuer)."],
            ["RedirectURL", "Exact registered callback URL (/auth/oauth/google/callback)."],
            ["Scopes", "Optional override; defaults to openid, email, profile."],
            ["Enabled", "bool; set true to enable the provider."],
          ]}
        />
      </Section>

      <Section title="Security & edge cases">
        <Callout variant="security" title="Subject and verified-email enforcement">
          <p>
            <code>go-auth</code> requires a non-empty <code>sub</code> claim and
            maps <code>email_verified</code> from the Google userinfo response
            to <code>EmailVerified</code>. If Google returns{" "}
            <code>email_verified: false</code>, the account is registered with{" "}
            <code>EmailVerified: false</code> and cannot auto-link to existing
            accounts (<code>409 OAUTH_ACCOUNT_LINK_CONFLICT</code> on collision).
          </p>
        </Callout>
        <Callout variant="info" title="Offline refresh & account picker">
          <p>
            Authorization requests automatically include{" "}
            <code>access_type=offline</code> and{" "}
            <code>prompt=select_account</code> so users can switch Google
            accounts and your backend can receive refresh tokens when encrypted
            with <code>TokenKEK</code>.
          </p>
        </Callout>
      </Section>

      <Section title="UserInfo payload">
        <JsonDrawer
          title="Google OIDC userinfo claims"
          status={200}
          statusLabel="JSON"
          data={{
            sub: "110169484474386276334",
            email: "ada@example.com",
            email_verified: true,
            name: "Ada Lovelace",
            picture: "https://lh3.googleusercontent.com/a/example",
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

func registerGoogle(registry *oauth.ProviderRegistry) error {
	provider := oauth.NewGoogleProvider(config.ProviderConfig{
		ClientID:     os.Getenv("GOOGLE_CLIENT_ID"),
		ClientSecret: os.Getenv("GOOGLE_CLIENT_SECRET"),
		RedirectURL:  "https://app.example.com/auth/oauth/google/callback",
	})
	return registry.Register(provider)
}`,
            },
            {
              label: "React (.tsx)",
              lang: "tsx",
              filename: "GoogleSignInButton.tsx",
              code: `export function GoogleSignInButton({ redirectTo = "/dashboard" }: { redirectTo?: string }) {
  function handleClick() {
    const params = new URLSearchParams({ redirect_url: redirectTo });
    window.location.assign(\`/auth/oauth/google?\${params.toString()}\`);
  }

  return (
    <button type="button" onClick={handleClick}>
      Continue with Google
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
