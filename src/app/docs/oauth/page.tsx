import { Callout, Code, EndpointTable, KeyTable, PageHeader, Section } from "@/components";

export default function OAuth() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="OAuth"
        lede="All seven providers — Google, GitHub, Apple, Microsoft, X, Facebook, Discord — on one PKCE + signed-state + verified-email foundation, bridged into the session engine."
      />
      <Section title="Flow defenses">
        <KeyTable
          rows={[
            ["PKCE everywhere", "32-byte verifiers, S256 challenge; plain method prohibited."],
            ["State CSRF", "HMAC-signed HttpOnly SameSite=Lax oauth_state cookie; constant-time validated, consumed on use."],
            ["Verified-email gate", "Linking or creation only when the provider asserts EmailVerified; otherwise fail closed."],
            ["Pre-hijacking guard", "Existing local account with an unverified email blocks auto-linking with 409."],
          ]}
        />
        <Callout variant="security" title="Never link on unverified email">
          <p>
            An attacker can create a provider account with someone
            else&apos;s address. Linking strictly on provider-verified email
            plus the 409 conflict guard is what makes account connection safe.
          </p>
        </Callout>
      </Section>
      <Section title="Google">
        <KeyTable
          rows={[
            ["Protocol", "OIDC authorization + userinfo; email_verified enforced."],
            ["Config", "ClientID, ClientSecret, RedirectURL pointing at /auth/oauth/google/callback."],
          ]}
        />
      </Section>
      <Section title="GitHub">
        <KeyTable
          rows={[
            ["Protocol", "Profile plus /user/emails fallback to resolve the primary verified address."],
            ["Config", "ClientID, ClientSecret, RedirectURL pointing at /auth/oauth/github/callback."],
          ]}
        />
      </Section>
      <Section title="Apple">
        <KeyTable
          rows={[
            ["Protocol", "form_post response mode; ES256 client secret; RS256 ID-token JWT validated against live JWKS with singleflight caching."],
            ["Config", "TeamID, KeyID, ClientID (Services ID), PEM-encoded PrivateKey, RedirectURL."],
          ]}
        />
      </Section>
      <Section title="Microsoft Entra ID">
        <KeyTable
          rows={[
            ["OIDC + JWKS", "Discovery-driven issuer match per tenant mode; RS256 verification with singleflight caching and refresh on unknown kid."],
            ["Tenant modes", "Single-tenant (your tenant ID), multi-tenant (organizations/common allowlist), personal accounts by registration."],
            ["nOauth defense", "Linking only for single-tenant, explicitly trusted tenants, or xms_edov == 1; personal accounts verified by registration."],
            ["Identity", "Resolved from oid/sub with email or preferred_username."],
          ]}
        />
      </Section>
      <Section title="X (Twitter)">
        <KeyTable
          rows={[
            ["Token exchange", "OAuth 2.0 Authorization Code + PKCE with HTTP Basic client auth (RFC 6749 §2.3.1)."],
            ["Missing email", "X often withholds email: the flow returns the provider-tuple login, links an active session, or fails closed with OAUTH_EMAIL_REQUIRED — never a synthetic address."],
            ["Config", "ClientID, ClientSecret, RedirectURL. Set OAUTH_EMAIL_REQUIRED behavior: fail closed or link from an active session."],
            ["Rate limits", "Provider 429s surface with their Retry-After preserved."],
          ]}
        />
      </Section>
      <Section title="Facebook">
        <KeyTable
          rows={[
            ["API pin", "Graph API v19.0+ on every call."],
            ["appsecret_proof", "HMAC-SHA256 proof attached to all calls."],
            ["Anti-substitution", "/debug_token must match your app_id before the profile is trusted."],
            ["Verified email", "Inferred from email presence on the verified profile."],
            ["Config", "ClientID (app_id), ClientSecret (app secret), GraphAPIVersion pinned to v19.0 or later."],
          ]}
        />
      </Section>
      <Section title="Discord">
        <KeyTable
          rows={[
            ["Identity", "/users/@me profile; provider user ID is the Snowflake string."],
            ["Avatar", "FormatDiscordAvatarURL builds the CDN URL from the avatar hash."],
            ["Email gate", "verified && email != \"\" enforced; anything else fails closed."],
            ["Config", "ClientID, ClientSecret, RedirectURL pointing at /auth/oauth/discord/callback."],
          ]}
        />
      </Section>
      <Section title="Provider credentials">
        <p>
          Secrets come from the environment and never touch logs — adapters
          redact via slog.LogValuer. Redirect URLs must match the registered
          callback path exactly or the provider rejects the exchange.
        </p>
        <Code
          code={`// Client secrets stay in the environment; only IDs are safe to print.
cfg.Google.ClientID = os.Getenv("GOOGLE_CLIENT_ID")
cfg.Google.ClientSecret = os.Getenv("GOOGLE_CLIENT_SECRET") // redacted in logs
cfg.Google.RedirectURL = "https://app.example.com/auth/oauth/google/callback"

// Fail closed when the provider will not assert a verified email.
cfg.X.RequireVerifiedEmail = true // OAUTH_EMAIL_REQUIRED instead of linking blind`}
        />
      </Section>
      <Section title="Registering providers">
        <Code
          code={`package main

import (
	"net/http"

	"github.com/kaiizer777/go-auth/handler"
	"github.com/kaiizer777/go-auth/oauth"
	"github.com/kaiizer777/go-auth/oauth/apple"
	"github.com/kaiizer777/go-auth/oauth/discord"
	"github.com/kaiizer777/go-auth/oauth/facebook"
	"github.com/kaiizer777/go-auth/oauth/github"
	"github.com/kaiizer777/go-auth/oauth/google"
	"github.com/kaiizer777/go-auth/oauth/microsoft"
	"github.com/kaiizer777/go-auth/oauth/x"
)

func mountOAuth(mux *http.ServeMux, cfg Config, svc *Service) *oauth.Registry {
	registry := oauth.NewRegistry()
	registry.Register("google", google.New(cfg.Google))
	registry.Register("github", github.New(cfg.GitHub))
	registry.Register("apple", apple.New(cfg.Apple))
	registry.Register("microsoft", microsoft.New(cfg.Microsoft))
	registry.Register("x", x.New(cfg.X))
	registry.Register("facebook", facebook.New(cfg.Facebook))
	registry.Register("discord", discord.New(cfg.Discord))

	// Router dispatches /auth/oauth/{provider} and /api/auth/oauth/*
	// over whatever is registered; callbacks stay CSRF-exempt.
	mux.Handle("/auth/oauth/", handler.OAuth(cfg, svc, registry))
	return registry
}`}
        />
      </Section>
      <Section title="Callback to session">
        <p>
          The provider callback links or creates the account, then issues a
          normal session (cookie or bearer) — the same session a password
          login would mint. Read it back like any authenticated request:
        </p>
        <Code
          code={`// After the provider redirects back to the callback URL,
// the response carries a session exactly like POST /auth/login.
sess := handler.SessionFromContext(r.Context()) // *session.Session, never the raw ID
_ = sess

// From the browser, start the flow with a redirect; the handler
// sets the signed oauth_state cookie for you.
http.Redirect(w, r, "/auth/oauth/google", http.StatusFound)`}
        />
      </Section>
      <Section title="Unverified-email link block">
        <p>
          A local account with an unverified address never auto-links to a
          provider identity — the flow stops with 409 and the addresses stay
          separate until the local email is verified.
        </p>
        <Code
          code={`// Provider asserts verified user@external.com, but the local
// account user@external.com is still unverified:
// → 409 OAUTH_ACCOUNT_LINK_CONFLICT, no session minted.
//
// After the user verifies the local address, retrying the same
// callback links the identities and issues a normal session.`}
        />
      </Section>
      <Section title="Routes">
        <EndpointTable
          rows={[
            ["GET", "/auth/oauth/{provider}", "Initiate flow; sets the signed state cookie, returns the provider URL."],
            ["GET/POST", "/auth/oauth/{provider}/callback", "Provider redirect target; exempt from Double Submit CSRF for form_post."],
          ]}
        />
        <p>
          Every route also exists under the /api/auth/oauth/* aliases. The
          callback completes by issuing a normal session (cookie or
          bearer).
        </p>
      </Section>
      <Section title="Errors">
        <EndpointTable
          rows={[
            ["403", "OAUTH_STATE_INVALID", "Missing, tampered, or replayed state."],
            ["400", "OAUTH_CODE_INVALID", "Code exchange rejected by the provider."],
            ["400", "OAUTH_EMAIL_UNVERIFIED", "Provider did not assert a verified email; fail closed."],
            ["400", "OAUTH_EMAIL_REQUIRED", "X withheld the address and no linkable session exists."],
            ["409", "OAUTH_ACCOUNT_LINK_CONFLICT", "Local account with unverified email blocks auto-link."],
            ["404", "OAUTH_PROVIDER_NOT_FOUND", "Unknown {provider} segment."],
            ["401", "OAUTH_ID_TOKEN_INVALID", "JWKS/JWT validation failed (Microsoft, Apple)."],
            ["403", "OAUTH_TENANT_INVALID", "Untrusted Microsoft tenant blocked by nOauth defense."],
            ["502", "OAUTH_TOKEN_EXCHANGE_FAILED", "Token endpoint rejected the code or credentials."],
            ["502", "OAUTH_PROVIDER_ERROR", "Provider-side failure during exchange or userinfo."],
            ["429", "OAUTH_RATE_LIMIT_EXCEEDED", "Provider throttled the exchange; honor Retry-After."],
          ]}
        />
        <Callout variant="security" title="Zero-leak telemetry">
          <p>
            Client secrets, app secrets, the state secret, and provider tokens
            are redacted via slog.LogValuer across all adapters.
          </p>
        </Callout>
      </Section>
    </div>
  );
}
