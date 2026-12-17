import {
  Callout,
  Code,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export default function MicrosoftOAuthPage() {
  return (
    <div>
      <PageHeader
        kicker="OAuth 2.0 · Provider"
        title="Microsoft Entra ID"
        lede="OIDC + JWKS verification across single-tenant, organizations, consumers, and common modes with strict nOauth email-verification defense."
      />

      <Section title="Console setup & endpoints">
        <p>
          Register an application in Microsoft Entra ID, add a Web redirect URI,
          and configure the tenant mode matching your audience.
        </p>
        <KeyTable
          rows={[
            [
              "Tenant modes",
              "common, organizations, consumers (9188040d-6c67-4c5b-b112-36a304b66dad), or a specific tenant GUID/domain. Tenant is mandatory when the provider is enabled — empty fails validation (no silent common default).",
            ],
            ["Default scopes", "openid profile email offline_access"],
            ["JWKS cache TTL", "24h default with singleflight refresh on unknown kid."],
            ["Identity key", "(provider_id, provider_tenant_id, sub) with oid fallback only if sub is absent."],
          ]}
        />
        <p>
          The canonical callback endpoint is{" "}
          <code>GET /auth/oauth/microsoft/callback</code>. In 0.6.0 it is the
          only callback route: the /api/auth aliases were removed, and
          /api/auth/oauth/microsoft/callback now returns{" "}
          <code>404 NOT_FOUND</code>.
        </p>
      </Section>

      <Section title="Configuration (config.MicrosoftConfig)">
        <KeyTable
          rows={[
            ["ClientID", "Entra ID Application (client) ID."],
            ["ClientSecret", "Entra ID client secret value (redacted via slog.LogValuer)."],
            ["Tenant", 'Tenant mode: "common", "organizations", "consumers", or specific tenant GUID. Required when the provider is enabled; empty is rejected. common/organizations with empty TrustedTenants trusts every admitted tenant (including personal accounts for common).'],
            ["TrustedTenants", "Allowlist of tenant GUIDs permitted for multi-tenant account linking. Empty with common/organizations trusts every admitted tenant."],
            ["RedirectURI", "Exact registered callback URL (/auth/oauth/microsoft/callback)."],
            ["Scopes", "Optional override; defaults to openid, profile, email, offline_access."],
            ["JWKSCacheTTL", "JWKS cache duration (defaults to 24h)."],
            ["Enabled", "bool; set true to enable the provider."],
          ]}
        />
      </Section>

      <Section title="Security: nOauth defense">
        <Callout variant="security" title="xms_edov & preferred_username rules">
          <p>
            To prevent <strong>nOauth</strong> cross-tenant email spoofing,{" "}
            <code>TrustedTenants</code> only allows multi-tenant authentication
            from listed tenant GUIDs and does not attest email verification.{" "}
            <code>go-auth</code> treats an Entra ID email as verified only when
            the token comes from the consumer tenant (
            <code>9188040d-6c67-4c5b-b112-36a304b66dad</code>) or carries{" "}
            <code>xms_edov</code> (<code>true</code> / <code>&quot;1&quot;</code>{" "}
            / <code>1</code>). Untrusted tenants fail with{" "}
            <code>400 OAUTH_TENANT_INVALID</code>, and{" "}
            <code>preferred_username</code> fallback never sets{" "}
            <code>EmailVerified: true</code>.
          </p>
        </Callout>
      </Section>

      <Section title="ID token claims">
        <JsonDrawer
          title="Microsoft Entra ID token claims"
          status={200}
          statusLabel="JWT"
          data={{
            iss: "https://login.microsoftonline.com/72f988bf-86f1-41af-91ab-2d7cd011db47/v2.0",
            sub: "AAAAAAAAAAAAAAAAAAAAAIkzqFVrSaSaFHy782bbtaQ",
            oid: "00000000-0000-0000-66f3-3332eca7ea81",
            tid: "72f988bf-86f1-41af-91ab-2d7cd011db47",
            email: "dev@contoso.com",
            xms_edov: true,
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
	"time"

	"github.com/kaiizer777/go-auth/config"
	"github.com/kaiizer777/go-auth/oauth"
)

func registerMicrosoft(registry *oauth.ProviderRegistry) error {
	provider := oauth.NewMicrosoftProvider(config.MicrosoftConfig{
		ClientID:       os.Getenv("MICROSOFT_CLIENT_ID"),
		ClientSecret:   os.Getenv("MICROSOFT_CLIENT_SECRET"),
		Tenant:         string(config.TenantOrganizations),
		TrustedTenants: []string{"72f988bf-86f1-41af-91ab-2d7cd011db47"},
		RedirectURI:    "https://app.example.com/auth/oauth/microsoft/callback",
		JWKSCacheTTL:   24 * time.Hour,
	})
	return registry.Register(provider)
}`,
            },
            {
              label: "React (.tsx)",
              lang: "tsx",
              filename: "MicrosoftSignInButton.tsx",
              code: `export function MicrosoftSignInButton() {
  function handleClick() {
    const params = new URLSearchParams({ redirect_url: "/dashboard" });
    window.location.assign(\`/auth/oauth/microsoft?\${params.toString()}\`);
  }

  return (
    <button type="button" onClick={handleClick}>
      Continue with Microsoft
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
