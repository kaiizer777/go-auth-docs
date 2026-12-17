import {
  Callout,
  Code,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export default function FacebookOAuthPage() {
  return (
    <div>
      <PageHeader
        kicker="OAuth 2.0 · Provider"
        title="Facebook"
        lede="Meta Graph API v19.0+ OAuth 2.0 with HMAC-SHA256 appsecret_proof, /debug_token Confused Deputy defense, and explicit AssertEmailVerified opt-in."
      />

      <Section title="Console setup & endpoints">
        <p>
          Create a Facebook Login app in Meta for Developers, pin Graph API
          v19.0 or newer, and add your Valid OAuth Redirect URI.
        </p>
        <KeyTable
          rows={[
            ["Graph API version", "v19.0+ enforced by config.ValidateGraphVersion (default v19.0)"],
            ["Default scopes", "email public_profile"],
            ["appsecret_proof", "HMAC-SHA256(access_token, app_secret) sent via X-AppSecret-Proof on /me and POST body on /debug_token"],
          ]}
        />
        <p>
          The canonical callback endpoint is{" "}
          <code>GET /auth/oauth/facebook/callback</code>. In 0.6.0 it is the
          only callback route: the /api/auth aliases were removed, and
          /api/auth/oauth/facebook/callback now returns{" "}
          <code>404 NOT_FOUND</code>.
        </p>
      </Section>

      <Section title="Configuration (config.FacebookConfig)">
        <KeyTable
          rows={[
            ["AppID", "Facebook App ID."],
            ["AppSecret", "Facebook App Secret (redacted via slog.LogValuer)."],
            ["RedirectURI", "Exact registered callback URL (/auth/oauth/facebook/callback)."],
            ["GraphVersion", 'Pinned Graph API version (defaults to "v19.0"; must be >= v19.0).'],
            ["AssertEmailVerified", "Defaults to false (fail-closed); must be explicitly enabled to trust Facebook email."],
            ["Scopes", "Optional override; defaults to email, public_profile."],
            ["Enabled", "Optional *bool; absent means enabled."],
          ]}
        />
      </Section>

      <Section title="Security & edge cases">
        <Callout variant="security" title="Confused Deputy defense via /debug_token">
          <p>
            Before reading <code>/me</code>, the adapter calls{" "}
            <code>/debug_token</code> with <code>appsecret_proof</code> and
            verifies <code>is_valid &amp;&amp; app_id == cfg.AppID</code> so
            tokens minted for another Facebook app cannot be substituted.
          </p>
        </Callout>
        <Callout variant="warning" title="AssertEmailVerified defaults to false">
          <p>
            Meta&apos;s Graph API does not return an independent{" "}
            <code>email_verified</code> boolean on <code>/me</code>.{" "}
            <code>AssertEmailVerified</code> defaults to <code>false</code>{" "}
            (fail-closed); pass{" "}
            <code>oauth.FacebookAssertEmailVerified()</code> to{" "}
            <code>oauth.NewFacebookProviderChecked</code> only if your app
            accepts Facebook&apos;s email assertion.
          </p>
        </Callout>
      </Section>

      <Section title="Token inspection & profile payload">
        <JsonDrawer
          title="Facebook /debug_token + /me summary"
          status={200}
          statusLabel="JSON"
          data={{
            debug_token: {
              app_id: "123456789012345",
              is_valid: true,
              user_id: "10224567890123456",
            },
            me: {
              id: "10224567890123456",
              name: "Grace Hopper",
              email: "grace@example.com",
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

func registerFacebook(registry *oauth.ProviderRegistry) error {
	provider, err := oauth.NewFacebookProviderChecked(
		config.FacebookConfig{
			AppID:               os.Getenv("FACEBOOK_APP_ID"),
			AppSecret:           os.Getenv("FACEBOOK_APP_SECRET"),
			RedirectURI:         "https://app.example.com/auth/oauth/facebook/callback",
			GraphVersion:        "v19.0",
			AssertEmailVerified: true,
		},
		oauth.FacebookAssertEmailVerified(),
	)
	if err != nil {
		return err
	}
	return registry.Register(provider)
}`,
            },
            {
              label: "React (.tsx)",
              lang: "tsx",
              filename: "FacebookSignInButton.tsx",
              code: `export function FacebookSignInButton() {
  function handleClick() {
    const params = new URLSearchParams({ redirect_url: "/dashboard" });
    window.location.assign(\`/auth/oauth/facebook?\${params.toString()}\`);
  }

  return (
    <button type="button" onClick={handleClick}>
      Continue with Facebook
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
