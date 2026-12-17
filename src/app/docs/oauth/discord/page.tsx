import {
  Callout,
  Code,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export default function DiscordOAuthPage() {
  return (
    <div>
      <PageHeader
        kicker="OAuth 2.0 · Provider"
        title="Discord"
        lede="Discord API v10 OAuth 2.0 with PKCE S256, Snowflake identity mapping, Pomelo/legacy avatar CDN resolution, and strict verified-email gating."
      />

      <Section title="Console setup & endpoints">
        <p>
          Create an application in the Discord Developer Portal and add your
          callback URL under OAuth2 Redirects.
        </p>
        <KeyTable
          rows={[
            ["Authorization URL", "https://discord.com/oauth2/authorize"],
            ["Token URL", "https://discord.com/api/v10/oauth2/token"],
            ["UserInfo URL", "https://discord.com/api/v10/users/@me"],
            ["Default scopes", "identify email"],
          ]}
        />
        <p>
          The canonical callback endpoint is{" "}
          <code>GET /auth/oauth/discord/callback</code>. In 0.6.0 it is the
          only callback route: the /api/auth aliases were removed, and
          /api/auth/oauth/discord/callback now returns{" "}
          <code>404 NOT_FOUND</code>.
        </p>
      </Section>

      <Section title="Configuration (config.DiscordConfig)">
        <KeyTable
          rows={[
            ["ClientID", "Discord Application Client ID."],
            ["ClientSecret", "Discord Application Client Secret (redacted via slog.LogValuer)."],
            ["RedirectURI", "Exact registered callback URL (/auth/oauth/discord/callback)."],
            ["Scopes", "Optional override; defaults to identify, email."],
            ["Enabled", "bool; set true to enable the provider."],
          ]}
        />
      </Section>

      <Section title="Security & edge cases">
        <Callout variant="security" title="Strict verified && email != &quot;&quot; gate">
          <p>
            <code>go-auth</code> sets <code>EmailVerified: true</code> only when{" "}
            <code>verified &amp;&amp; email != &quot;&quot;</code> from{" "}
            <code>/users/@me</code>. Unverified Discord accounts are still
            registered with <code>EmailVerified: false</code> and cannot
            auto-link to existing accounts (<code>409 OAUTH_ACCOUNT_LINK_CONFLICT</code>{" "}
            on collision).
          </p>
        </Callout>
        <Callout variant="info" title="Snowflake IDs, global_name & avatar URLs">
          <p>
            User identity uses the Discord Snowflake <code>id</code>, preferring{" "}
            <code>global_name</code> with fallback to <code>username</code>.{" "}
            <code>FormatDiscordAvatarURL</code> resolves animated{" "}
            <code>a_</code> hashes to <code>.gif</code>, static hashes to{" "}
            <code>.png</code>, Pomelo default avatars via{" "}
            <code>(uid &gt;&gt; 22) % 6</code>, and legacy discriminators via{" "}
            <code>discNum % 5</code>.
          </p>
        </Callout>
      </Section>

      <Section title="User payload">
        <JsonDrawer
          title="Discord /api/v10/users/@me response"
          status={200}
          statusLabel="JSON"
          data={{
            id: "80351110224678912",
            username: "nelly",
            global_name: "Nelly",
            discriminator: "0",
            avatar: "a_8342729096ea3675442027381ff50dfe",
            email: "nelly@example.com",
            verified: true,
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

func registerDiscord(registry *oauth.ProviderRegistry) error {
	provider := oauth.NewDiscordProvider(config.DiscordConfig{
		ClientID:     os.Getenv("DISCORD_CLIENT_ID"),
		ClientSecret: os.Getenv("DISCORD_CLIENT_SECRET"),
		RedirectURI:  "https://app.example.com/auth/oauth/discord/callback",
	})
	return registry.Register(provider)
}`,
            },
            {
              label: "React (.tsx)",
              lang: "tsx",
              filename: "DiscordSignInButton.tsx",
              code: `export function DiscordSignInButton() {
  function handleClick() {
    const params = new URLSearchParams({ redirect_url: "/dashboard" });
    window.location.assign(\`/auth/oauth/discord?\${params.toString()}\`);
  }

  return (
    <button type="button" onClick={handleClick}>
      Continue with Discord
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
