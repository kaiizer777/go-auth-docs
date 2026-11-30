import Link from "next/link";
import { Callout, Code, EndpointTable, KeyTable, PageHeader, Section } from "@/components";

export default function OAuthExtended() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="OAuth: Microsoft, X, Facebook, Discord"
        lede="Microsoft Entra ID, X, Facebook, and Discord on the same PKCE + signed-state + verified-email foundation as the Google, GitHub, and Apple providers, each with provider-specific defenses."
      />
      <Section title="Shared invariants">
        <p>
          All four providers enforce 32-byte PKCE verifiers, consume the
          signed state cookie on first verification, fail closed without a
          verified email, and preserve cookie/bearer transport binding. No
          synthetic emails are ever minted. See{" "}
          <Link href="/docs/oauth" className="text-emerald-300 hover:underline">
            OAuth: Google, GitHub, Apple
          </Link>{" "}
          for the base flow; this page covers only what differs per provider.
        </p>
      </Section>
      <Section title="Microsoft Entra ID">
        <KeyTable
          rows={[
            ["OIDC + JWKS", "Discovery-driven issuer match per tenant mode; RS256 verification with singleflight caching and refresh on unknown kid."],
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
          ]}
        />
      </Section>
      <Section title="Discord">
        <KeyTable
          rows={[
            ["Identity", "/users/@me profile; provider user ID is the Snowflake string."],
            ["Avatar", "FormatDiscordAvatarURL builds the CDN URL from the avatar hash."],
            ["Email gate", "verified && email != \"\" enforced; anything else fails closed."],
          ]}
        />
      </Section>
      <Section title="Registering providers">
        <Code
          code={`registry := oauth.NewRegistry()
registry.Register("microsoft", microsoft.New(cfg.Microsoft))
registry.Register("x", x.New(cfg.X))
registry.Register("facebook", facebook.New(cfg.Facebook))
registry.Register("discord", discord.New(cfg.Discord))

// Router dispatches /auth/oauth/{provider} and /api/auth/oauth/*
// over whatever is registered; callbacks stay CSRF-exempt.`}
        />
      </Section>
      <Section title="Provider errors">
        <EndpointTable
          rows={[
            ["400", "OAUTH_EMAIL_REQUIRED", "X withheld the address and no linkable session exists."],
            ["429", "OAUTH_RATE_LIMIT_EXCEEDED", "Provider throttled the exchange; honor Retry-After."],
            ["502", "OAUTH_TOKEN_EXCHANGE_FAILED", "Token endpoint rejected the code or credentials."],
            ["401", "OAUTH_ID_TOKEN_INVALID", "JWKS/JWT validation failed (Microsoft, Apple)."],
            ["403", "OAUTH_TENANT_INVALID", "Untrusted Microsoft tenant blocked by nOauth defense."],
          ]}
        />
        <Callout variant="security" title="Zero-leak telemetry">
          <p>
            Client secrets, app secrets, the state secret, and provider tokens
            are redacted via slog.LogValuer across all four adapters.
          </p>
        </Callout>
      </Section>
    </div>
  );
}
