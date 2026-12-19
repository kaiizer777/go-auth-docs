import {
  Callout,
  Code,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export default function GitHubOAuthPage() {
  return (
    <div>
      <PageHeader
        kicker="OAuth 2.0 · Provider"
        title="GitHub"
        lede="OAuth 2.0 authorization code flow with PKCE S256 and automatic /user/emails fallback to resolve primary verified addresses."
      />

      <Section title="Console setup & endpoints">
        <p>
          Register an OAuth App in GitHub Developer Settings and set the
          Authorization callback URL to your canonical callback endpoint.
        </p>
        <KeyTable
          rows={[
            ["Authorization URL", "https://github.com/login/oauth/authorize"],
            ["Token URL", "https://github.com/login/oauth/access_token"],
            ["User API", "https://api.github.com/user"],
            ["Emails API", "https://api.github.com/user/emails"],
            ["Default scopes", "read:user user:email"],
          ]}
        />
        <p>
          The canonical callback endpoint is{" "}
          <code>GET /auth/oauth/github/callback</code>. In 0.6.0 it is the
          only callback route: the /api/auth aliases were removed, and
          /api/auth/oauth/github/callback now returns{" "}
          <code>404 NOT_FOUND</code>.
        </p>
      </Section>

      <Section title="Configuration">
        <KeyTable
          rows={[
            ["ClientID", "GitHub OAuth App Client ID."],
            ["ClientSecret", "GitHub OAuth App Client Secret (json:\"-\" and redacted via slog.LogValuer)."],
            ["RedirectURL", "Exact registered callback URL (/auth/oauth/github/callback)."],
            ["Scopes", "Optional override; defaults to read:user, user:email."],
            ["Enabled", "bool; set true to enable the provider."],
          ]}
        />
      </Section>

      <Section title="Security & hidden-email resolution">
        <Callout variant="security" title="Primary + verified email gate">
          <p>
            GitHub users often keep their profile email private, leaving{" "}
            <code>email</code> null on <code>/user</code>. When{" "}
            <code>user:email</code> is granted, <code>go-auth</code> queries{" "}
            <code>/user/emails</code> and only sets{" "}
            <code>EmailVerified: true</code> for an address that is both{" "}
            <code>primary</code> and <code>verified</code> (or a public email
            confirmed as <code>verified</code> in <code>/user/emails</code>).
            Unverified addresses are registered with{" "}
            <code>EmailVerified: false</code> and cannot auto-link to existing
            accounts (<code>409 OAUTH_ACCOUNT_LINK_CONFLICT</code> on collision).
          </p>
        </Callout>
      </Section>

      <Section title="User & emails payload">
        <JsonDrawer
          title="GitHub /user/emails response"
          status={200}
          statusLabel="JSON"
          data={[
            {
              email: "octocat@example.com",
              primary: true,
              verified: true,
              visibility: "private",
            },
            {
              email: "unverified@example.com",
              primary: false,
              verified: false,
              visibility: null,
            },
          ]}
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

func registerGitHub(registry *oauth.ProviderRegistry) error {
	provider := oauth.NewGitHubProvider(config.ProviderConfig{
		ClientID:     os.Getenv("GITHUB_CLIENT_ID"),
		ClientSecret: os.Getenv("GITHUB_CLIENT_SECRET"),
		RedirectURL:  "https://app.example.com/auth/oauth/github/callback",
	})
	return registry.Register(provider)
}`,
            },
            {
              label: "React (.tsx)",
              lang: "tsx",
              filename: "GitHubSignInButton.tsx",
              code: `export function GitHubSignInButton({ link = false }: { link?: boolean }) {
  function handleClick() {
    const params = new URLSearchParams({ redirect_url: "/dashboard" });
    if (link) params.set("link", "true");
    window.location.assign(\`/auth/oauth/github?\${params.toString()}\`);
  }

  return (
    <button type="button" onClick={handleClick}>
      {link ? "Link GitHub account" : "Continue with GitHub"}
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
