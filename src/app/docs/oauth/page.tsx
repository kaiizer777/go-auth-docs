import { Callout, Code, EndpointTable, KeyTable, PageHeader, Section } from "@/components";

export default function OAuth() {
  return (
    <div>
      <PageHeader
        kicker="Security & login"
        title="OAuth (Big 3)"
        lede="Google, GitHub, and Apple sign-in with mandatory PKCE, signed state CSRF defense, verified-email linking, and a bridge into the Phase 4 session engine."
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
      <Section title="Provider notes">
        <KeyTable
          rows={[
            ["Google", "OIDC authorization + userinfo; email_verified enforced."],
            ["GitHub", "Profile plus /user/emails fallback to resolve the primary verified address."],
            ["Apple", "form_post response mode; ES256 client secret; RS256 ID-token JWT validated against live JWKS with singleflight caching."],
          ]}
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
          callback completes by issuing a normal Phase 4 session (cookie or
          bearer).
        </p>
      </Section>
      <Section title="Initiating a flow">
        <Code
          code={`// The handler sets the signed oauth_state cookie for you.
// Point the browser at the initiation URL:
window.location.href = "/auth/oauth/google";

// After the provider redirects back to the callback URL,
// the response carries a session exactly like POST /auth/login.
const me = await (await fetch("/auth/session")).json();`}
          lang="js"
        />
        <Code
          code={`// Same flow from a Go handler: redirect to the initiation URL.
// The callback issues a normal Phase 4 session (cookie or bearer).
http.Redirect(w, r, "/auth/oauth/google", http.StatusFound)

// Read it back like any authenticated request:
sess := handler.SessionFromContext(r.Context()) // *session.Session, never the raw ID
_ = sess`}
        />
      </Section>
      <Section title="Errors">
        <EndpointTable
          rows={[
            ["403", "OAUTH_STATE_INVALID", "Missing, tampered, or replayed state."],
            ["400", "OAUTH_CODE_INVALID", "Code exchange rejected by the provider."],
            ["400", "OAUTH_EMAIL_UNVERIFIED", "Provider did not assert a verified email; fail closed."],
            ["409", "OAUTH_ACCOUNT_LINK_CONFLICT", "Local account with unverified email blocks auto-link."],
            ["404", "OAUTH_PROVIDER_NOT_FOUND", "Unknown {provider} segment."],
            ["502", "OAUTH_PROVIDER_ERROR", "Provider-side failure during exchange or userinfo."],
          ]}
        />
      </Section>
    </div>
  );
}
