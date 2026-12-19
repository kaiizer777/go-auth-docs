import Link from "next/link";
import {
  Callout,
  Code,
  EndpointTable,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export default function OAuth() {
  return (
    <div>
      <PageHeader
        kicker="OAuth 2.0"
        title="Overview & Security"
        lede="All seven providers — Google, GitHub, Apple, Microsoft Entra ID, X, Facebook, and Discord — on one PKCE S256, signed-state, and verified-email foundation bridged into the session engine."
      />

      <Section title="Flow defenses">
        <KeyTable
          rows={[
            [
              "PKCE S256",
              "32-byte CSPRNG verifier (43-char base64url) with S256 code challenge; plain method is prohibited.",
            ],
            [
              "State CSRF & replay",
              "oauth_state HttpOnly cookie (SameSite=Lax default, SameSite=None; Secure=true for Apple form_post) carrying HMAC-SHA256 signed OAuthStatePayload; constant-time verified and consumed once.",
            ],
            [
              "OIDC nonces",
              "16-byte CSPRNG nonce bound in signed state and verified against the ID token on OIDCProvider implementations.",
            ],
            [
              "Verified-email gate",
              "Unverified OAuth accounts (EmailVerified: false) can still register, but auto-linking to an existing account requires EmailVerified: true and fails with 409 OAUTH_ACCOUNT_LINK_CONFLICT on collision.",
            ],
            [
              "Pre-hijacking guard",
              "Existing local account with an unverified email (or owned by another account) blocks auto-linking with 409 OAUTH_ACCOUNT_LINK_CONFLICT.",
            ],
          ]}
        />
        <Callout variant="security" title="Never link on unverified email">
          <p>
            An attacker can register a provider account with someone else&apos;s
            address. <code>go-auth</code> allows registering unverified OAuth
            accounts (<code>EmailVerified: false</code>), but never auto-links
            them to existing accounts—returning{" "}
            <code>409 OAUTH_ACCOUNT_LINK_CONFLICT</code> on email collision.
          </p>
        </Callout>
      </Section>

      <Section title="Core configuration & secrets">
        <KeyTable
          rows={[
            [
              "StateSecret",
              "Required HMAC-SHA256 signing key for oauth_state cookies (minimum 32 bytes).",
            ],
            [
              "TokenKEK",
              "Keyring in kid:base64key format (32-byte keys, env GOAUTH_TOKEN_KEK) used to encrypt stored provider tokens at rest.",
            ],
            [
              "StateCookieName / Path",
              'Defaults to "oauth_state" and "/"; StateCookieSameSite defaults to Lax. / and /auth are the accepted paths; narrower paths such as /auth/oauth are rejected at validation, and cookie writers fall back to / when the configured value does not cover the mounted /auth route family (config/config.go:937-939,1055-1057, config/config.go:1347-1371, handler/handler.go:396-397; CHANGELOG.md:12-14).',
            ],
            [
              "StateTTL",
              "Maximum lifetime for an in-flight authorization state cookie (default 10m).",
            ],
            [
              "CallbackBaseURL",
              "Unused; configure RedirectURL / RedirectURI per provider.",
            ],
          ]}
        />
        <Callout variant="warning" title="Secret length and key rotation">
          <p>
            <code>StateSecret</code> must be at least 32 bytes or startup
            validation rejects the configuration. Provide{" "}
            <code>GOAUTH_TOKEN_KEK</code> in <code>kid:base64key</code> format
            whenever storing refresh or access tokens; decryption failures
            surface as <code>500 OAUTH_TOKEN_DECRYPTION_FAILED</code>.
          </p>
        </Callout>
        <Code
          lang="go"
          code={`oCfg := config.OAuthConfig{
	StateSecret:     os.Getenv("GOAUTH_STATE_SECRET"), // >= 32 bytes
	TokenKEK:        os.Getenv("GOAUTH_TOKEN_KEK"),    // kid:base64key (32-byte key)
	StateTTL:        10 * time.Minute,
	Providers: map[string]config.ProviderConfig{
		"google": {
			ClientID:     os.Getenv("GOOGLE_CLIENT_ID"),
			ClientSecret: os.Getenv("GOOGLE_CLIENT_SECRET"), // json:"-" and redacted via slog.LogValuer
			RedirectURL:  "https://app.example.com/auth/oauth/google/callback",
		},
	},
}`}
        />
      </Section>

      <Section title="Registering providers">
        <p>
          All seven provider constructors live directly in{" "}
          <code>github.com/kaiizer777/go-auth/oauth</code> and register onto an{" "}
          <code>*oauth.ProviderRegistry</code> (returned by{" "}
          <code>oauth.NewRegistry()</code>) with single-argument{" "}
          <code>Register(provider)</code>. Pass the registry to{" "}
          <code>goauth.NewWithStore</code> via{" "}
          <code>goauth.WithOAuthRegistry</code> (or register individual
          providers with <code>goauth.WithOAuthProvider</code>), or construct
          the service directly with{" "}
          <code>oauth.NewServiceWithRegistry(store, sessionSvc, registry, cfg)</code>
          , which returns <code>(oauth.Service, error)</code> and fails fast on
          a <code>nil</code> store, session service, registry, or invalid{" "}
          <code>TokenKEK</code>.
        </p>
        <Code
          lang="go"
          code={`package main

import (
	"log"

	"github.com/kaiizer777/go-auth/config"
	"github.com/kaiizer777/go-auth/oauth"
)

func buildOAuthRegistry(oCfg config.OAuthConfig) (*oauth.ProviderRegistry, error) {
	registry := oauth.NewRegistry()

	providers := []oauth.Provider{
		oauth.NewGoogleProvider(oCfg.Providers["google"]),
		oauth.NewGitHubProvider(oCfg.Providers["github"]),
		oauth.NewAppleProvider(oCfg.Providers["apple"]),
		oauth.NewMicrosoftProvider(*oCfg.Microsoft),
		oauth.NewXProvider(*oCfg.X),
		oauth.NewDiscordProvider(*oCfg.Discord),
	}

	fb, err := oauth.NewFacebookProviderChecked(
		*oCfg.Facebook,
		oauth.FacebookAssertEmailVerified(), // explicit opt-in required
	)
	if err != nil {
		return nil, err
	}
	providers = append(providers, fb)

	for _, p := range providers {
		if err := registry.Register(p); err != nil {
			log.Printf("register %s: %v", p.ID(), err)
			return nil, err
		}
	}
	return registry, nil
}`}
        />
      </Section>

      <Section title="Full-stack integration">
        <p>
          Initiate login or explicit account linking (<code>?link=true</code>)
          via browser redirect. On callback, cookie mode sets session cookies
          and redirects, while bearer mode (<code>X-Auth-Type: bearer</code>{" "}
          header) returns <code>200</code> JSON with{" "}
          <code>Cache-Control: no-store</code>.
        </p>
        <Code
          syncKey="oauth-stack"
          tabs={[
            {
              label: "Go",
              lang: "go",
              code: `// Canonical routes wired by handler.Handler:
// GET      /auth/oauth/{provider}          -> OAuthInitiate (?redirect_url=..., ?link=true)
// GET/POST /auth/oauth/{provider}/callback -> OAuthCallback

mux.HandleFunc("GET /auth/oauth/{provider}", h.OAuthInitiate)
mux.HandleFunc("GET /auth/oauth/{provider}/callback", h.OAuthCallback)
mux.HandleFunc("POST /auth/oauth/{provider}/callback", h.OAuthCallback)

// Inside protected handlers after callback completes:
sess := handler.SessionFromContext(r.Context())
_ = sess`,
            },
            {
              label: "React (.tsx)",
              lang: "tsx",
              filename: "OAuthButtons.tsx",
              code: `import { useEffect, useState } from "react";

type Provider = "google" | "github" | "apple" | "microsoft" | "x" | "facebook" | "discord";

export function OAuthButtons({ linkMode = false }: { linkMode?: boolean }) {
  const [errorCode, setErrorCode] = useState<string | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setErrorCode(params.get("error"));
  }, []);

  function startOAuth(provider: Provider) {
    const query = new URLSearchParams({ redirect_url: "/dashboard" });
    if (linkMode) query.set("link", "true");
    window.location.assign(\`/auth/oauth/\${provider}?\${query.toString()}\`);
  }

  return (
    <div>
      {errorCode === "OAUTH_ACCOUNT_LINK_CONFLICT" && (
        <p role="alert">
          Verify your existing account email before linking this provider.
        </p>
      )}
      {errorCode === "OAUTH_EMAIL_REQUIRED" && (
        <p role="alert">
          This provider did not share an email. Sign in first, then link it.
        </p>
      )}
      <button type="button" onClick={() => startOAuth("google")}>
        Continue with Google
      </button>
      <button type="button" onClick={() => startOAuth("x")}>
        {linkMode ? "Link X account" : "Continue with X"}
      </button>
    </div>
  );
}`,
            },
          ]}
        />
      </Section>

      <Section title="Google" id="google">
        <KeyTable
          rows={[
            [
              "Protocol",
              "OIDC authorization + userinfo; enforces sub and email_verified.",
            ],
            [
              "Params",
              "Sets access_type=offline and prompt=select_account; default scopes openid email profile.",
            ],
            [
              "Callback",
              "/auth/oauth/google/callback",
            ],
          ]}
        />
        <p>
          <Link href="/docs/oauth/google" className="text-emerald-400 hover:underline">
            Read the dedicated Google OAuth guide →
          </Link>
        </p>
      </Section>

      <Section title="GitHub" id="github">
        <KeyTable
          rows={[
            [
              "Protocol",
              "Fetches /user plus /user/emails fallback to resolve the primary verified address.",
            ],
            [
              "Scopes",
              "Default scopes: read:user user:email.",
            ],
            [
              "Callback",
              "/auth/oauth/github/callback",
            ],
          ]}
        />
        <p>
          <Link href="/docs/oauth/github" className="text-emerald-400 hover:underline">
            Read the dedicated GitHub OAuth guide →
          </Link>
        </p>
      </Section>

      <Section title="Apple" id="apple">
        <KeyTable
          rows={[
            [
              "Protocol",
              "response_mode=form_post; dynamic ES256 client-secret JWT; RS256 ID token verified via appleid.apple.com/auth/keys.",
            ],
            [
              "State cookie",
              "stateCookiePolicy escalates oauth_state to SameSite=None; Secure=true for cross-site POST.",
            ],
            [
              "Callback",
              "POST /auth/oauth/apple/callback",
            ],
          ]}
        />
        <p>
          <Link href="/docs/oauth/apple" className="text-emerald-400 hover:underline">
            Read the dedicated Apple OAuth guide →
          </Link>
        </p>
      </Section>

      <Section title="Microsoft Entra ID" id="microsoft-entra-id">
        <KeyTable
          rows={[
            [
              "Tenant modes",
              "common, organizations, consumers (9188040d-6c67-4c5b-b112-36a304b66dad), or specific tenant GUID/domain. Tenant is mandatory when the provider is enabled — empty fails validation.",
            ],
            [
              "nOauth defense",
              "Email verified only on single-tenant match, consumer tenant, or xms_edov == 1; preferred_username never verifies email.",
            ],
            [
              "Callback",
              "/auth/oauth/microsoft/callback",
            ],
          ]}
        />
        <p>
          <Link href="/docs/oauth/microsoft" className="text-emerald-400 hover:underline">
            Read the dedicated Microsoft Entra ID guide →
          </Link>
        </p>
      </Section>

      <Section title="X (Twitter)" id="x">
        <KeyTable
          rows={[
            [
              "Token auth",
              "HTTP Basic Auth per RFC 6749 §2.3.1 (client_id omitted from form body).",
            ],
            [
              "Subject-only",
              "Email is empty and EmailVerified is false; requires ?link=true on an active session or fails with OAUTH_EMAIL_REQUIRED.",
            ],
            [
              "Callback",
              "/auth/oauth/x/callback",
            ],
          ]}
        />
        <p>
          <Link href="/docs/oauth/x" className="text-emerald-400 hover:underline">
            Read the dedicated X OAuth guide →
          </Link>
        </p>
      </Section>

      <Section title="Facebook" id="facebook">
        <KeyTable
          rows={[
            [
              "Graph API",
              "v19.0+ enforced by config.ValidateGraphVersion; HMAC-SHA256 X-AppSecret-Proof attached to requests.",
            ],
            [
              "Confused Deputy",
              "/debug_token verifies is_valid && app_id == cfg.AppID; AssertEmailVerified defaults to false.",
            ],
            [
              "Callback",
              "/auth/oauth/facebook/callback",
            ],
          ]}
        />
        <p>
          <Link href="/docs/oauth/facebook" className="text-emerald-400 hover:underline">
            Read the dedicated Facebook OAuth guide →
          </Link>
        </p>
      </Section>

      <Section title="Discord" id="discord">
        <KeyTable
          rows={[
            [
              "Identity",
              "API v10 /users/@me Snowflake ID, global_name fallback to username, FormatDiscordAvatarURL helper.",
            ],
            [
              "Email gate",
              "Enforces verified && email != \"\" or fails closed.",
            ],
            [
              "Callback",
              "/auth/oauth/discord/callback",
            ],
          ]}
        />
        <p>
          <Link href="/docs/oauth/discord" className="text-emerald-400 hover:underline">
            Read the dedicated Discord OAuth guide →
          </Link>
        </p>
      </Section>

      <Section title="Routes">
        <EndpointTable
          rows={[
            [
              "GET",
              "/auth/oauth/{provider}",
              "Initiate flow; sets signed oauth_state cookie, 302 to provider. Supports ?redirect_url=... and ?link=true.",
            ],
            [
              "GET/POST",
              "/auth/oauth/{provider}/callback",
              "Provider callback (POST for Apple form_post). Cookie redirect by default; 200 JSON in bearer mode.",
            ],
          ]}
        />
        <p>
          In 0.6.0 the <code>/api/auth</code> alias family is removed:{" "}
          <code>/api/auth/oauth/*</code> now returns{" "}
          <code>404 NOT_FOUND</code>, while{" "}
          <code>/auth/oauth/*</code> is unchanged. Requests carrying the{" "}
          <code>X-Auth-Type: bearer</code> header receive a bearer token JSON
          payload with <code>Cache-Control: no-store</code>.
        </p>
        <JsonDrawer
          title="Bearer mode callback response"
          status={200}
          statusLabel="OK"
          data={{
            user_id: "usr_01J9X7K2M4P8Q",
            token: "goa_live_...",
            expires_at: "2026-12-03T00:00:00Z",
          }}
        />
      </Section>

      <Section title="Errors">
        <EndpointTable
          rows={[
            ["403", "OAUTH_STATE_INVALID", "Missing, tampered, expired, or replayed state cookie."],
            ["400", "OAUTH_CODE_INVALID", "Authorization code exchange rejected by provider."],
            ["400", "OAUTH_EMAIL_UNVERIFIED", "Provider did not assert a verified email; fail closed."],
            ["400", "OAUTH_EMAIL_REQUIRED", "Provider withheld email (e.g. X) and no linkable session exists."],
            ["400", "OAUTH_TENANT_INVALID", "Untrusted Microsoft tenant blocked by nOauth defense."],
            ["409", "OAUTH_ACCOUNT_LINK_CONFLICT", "Local account with unverified email or conflicting owner blocks auto-link."],
            ["409", "OAUTH_ACCOUNT_ALREADY_LINKED", "Provider identity is already linked to another user."],
            ["404", "OAUTH_PROVIDER_NOT_FOUND", "Unknown or unconfigured {provider} slug."],
            ["404", "OAUTH_ACCOUNT_NOT_LINKED", "Unlink requested for a provider not linked to the user."],
            ["401", "OAUTH_ID_TOKEN_INVALID", "JWKS/JWT validation failed (Apple, Microsoft)."],
            ["401", "OAUTH_REAUTH_REQUIRED", "Fresh re-authentication required before sensitive linking action."],
            ["501", "OAUTH_REFRESH_UNSUPPORTED", "Provider adapter does not implement TokenRefresher."],
            ["502", "OAUTH_TOKEN_EXCHANGE_FAILED", "Token endpoint rejected the code or client credentials."],
            ["502", "OAUTH_PROVIDER_ERROR", "Upstream provider failure during exchange or userinfo."],
            ["429", "OAUTH_RATE_LIMIT_EXCEEDED", "Provider throttled the exchange; honor Retry-After."],
            ["500", "OAUTH_TOKEN_DECRYPTION_FAILED", "Stored OAuth token could not be decrypted with TokenKEK."],
          ]}
        />
        <Callout variant="security" title="Zero-leak telemetry">
          <p>
            Client secrets, app secrets, <code>StateSecret</code>,{" "}
            <code>TokenKEK</code>, and provider tokens are redacted via{" "}
            <code>slog.LogValuer</code> (<code>LogValue()</code>) across{" "}
            <code>ProviderConfig</code>, <code>AppleConfig</code>,{" "}
            <code>EntraConfig</code>, and <code>FacebookProviderConfig</code>;{" "}
            <code>ProviderConfig.ClientSecret</code> and{" "}
            <code>AppleConfig.PrivateKey</code> also carry{" "}
            <code>{`json:"-"`}</code> tags.
          </p>
        </Callout>
      </Section>
    </div>
  );
}
