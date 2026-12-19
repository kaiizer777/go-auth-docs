import {
  Callout,
  Code,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export default function AppleOAuthPage() {
  return (
    <div>
      <PageHeader
        kicker="OAuth 2.0 · Provider"
        title="Apple"
        lede="Sign in with Apple using response_mode=form_post, dynamic ES256 client-secret JWTs, live JWKS RS256 verification, and repeat-login identity resolution."
      />

      <Section title="Console setup & endpoints">
        <p>
          Configure a Services ID, enable Sign in with Apple, and generate a
          P-256 private key (<code>.p8</code>) in Apple Developer Portal.
        </p>
        <KeyTable
          rows={[
            ["Authorization URL", "https://appleid.apple.com/auth/authorize"],
            ["Token URL", "https://appleid.apple.com/auth/token"],
            ["JWKS URL", "https://appleid.apple.com/auth/keys (24h TTL, singleflight, 2048-bit RSA min)"],
            ["Response mode", "form_post (POST callback)"],
            ["Default scopes", "name email"],
          ]}
        />
        <p>
          The canonical <code>form_post</code> callback endpoint is{" "}
          <code>POST /auth/oauth/apple/callback</code>. In 0.6.0 it is the only
          callback route: the /api/auth aliases were removed, and
          /api/auth/oauth/apple/callback now returns{" "}
          <code>404 NOT_FOUND</code>.
        </p>
      </Section>

      <Section title="Configuration">
        <KeyTable
          rows={[
            ["ClientID", "Apple Services ID (e.g. com.example.web)."],
            ["Apple.TeamID", "10-character Apple Developer Team ID."],
            ["Apple.KeyID", "10-character Key ID for the Sign in with Apple .p8 key."],
            ["Apple.PrivateKey", "PEM-encoded PKCS#8 P-256 private key used to sign 5-minute ES256 client secrets (tagged json:\"-\" and redacted via LogValue()/String()/GoString())."],
            ["RedirectURL", "Exact HTTPS callback URL (/auth/oauth/apple/callback)."],
            ["Scopes", "Optional override; defaults to name, email."],
          ]}
        />
      </Section>

      <Section title="Security & edge cases">
        <Callout variant="warning" title="Cross-site form_post SameSite escalation">
          <p>
            Apple delivers the authorization code and state via a cross-site{" "}
            <code>POST</code> (<code>response_mode=form_post</code>). Browsers
            strip <code>SameSite=Lax</code> cookies on cross-site POSTs, so{" "}
            <code>stateCookiePolicy</code> automatically escalates{" "}
            <code>oauth_state</code> to <code>SameSite=None; Secure=true</code>{" "}
            for Apple flows. Your callback must be served over HTTPS.
          </p>
        </Callout>
        <Callout variant="info" title="Repeat-login omitted email">
          <p>
            Apple only sends the user&apos;s <code>email</code> and{" "}
            <code>name</code> on the very first authorization consent. On
            subsequent logins, <code>HandleCallback</code> resolves the existing{" "}
            <code>(provider_id, provider_user_id)</code> link first before
            enforcing the email requirement.
          </p>
        </Callout>
      </Section>

      <Section title="ID token claims">
        <JsonDrawer
          title="Apple RS256 ID token claims"
          status={200}
          statusLabel="JWT"
          data={{
            iss: "https://appleid.apple.com",
            aud: "com.example.web",
            sub: "001234.abcdef1234567890abcdef1234567890.1234",
            email: "user@privaterelay.appleid.com",
            email_verified: true,
            nonce_supported: true,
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

func registerApple(registry *oauth.ProviderRegistry) error {
	provider := oauth.NewAppleProvider(config.ProviderConfig{
		ClientID: os.Getenv("APPLE_SERVICES_ID"),
		Apple: config.AppleConfig{
			TeamID:     os.Getenv("APPLE_TEAM_ID"),
			KeyID:      os.Getenv("APPLE_KEY_ID"),
			PrivateKey: os.Getenv("APPLE_PRIVATE_KEY_PEM"), // PKCS#8 P-256 .p8 contents (json:"-")
		},
		RedirectURL: "https://app.example.com/auth/oauth/apple/callback",
	})
	return registry.Register(provider)
}`,
            },
            {
              label: "React (.tsx)",
              lang: "tsx",
              filename: "AppleSignInButton.tsx",
              code: `export function AppleSignInButton() {
  function handleClick() {
    // Redirects to Apple; Apple posts back to POST /auth/oauth/apple/callback
    const params = new URLSearchParams({ redirect_url: "/dashboard" });
    window.location.assign(\`/auth/oauth/apple?\${params.toString()}\`);
  }

  return (
    <button type="button" onClick={handleClick}>
      Continue with Apple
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
