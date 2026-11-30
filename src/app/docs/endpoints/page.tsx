import { Callout, Code, EndpointTable, KeyTable, PageHeader, Section } from "@/components";

export default function Endpoints() {
  return (
    <div>
      <PageHeader
        kicker="Reference"
        title="Endpoint reference"
        lede="Every mounted route in the library. Most canonical /auth paths map 1:1 under /api/auth; three aliases are renamed (see Alias paths). OAuth callbacks are the only CSRF-exempt routes."
      />
      <Section title="Health & pre-auth">
        <EndpointTable
          rows={[
            ["GET", "/health, /ready, /version", "Liveness, DB-backed readiness, build version."],
            ["GET", "/auth/csrf (+ alias)", "Pre-auth CSRF token acquisition; reuses a valid cookie."],
          ]}
        />
      </Section>
      <Section title="Core auth">
        <EndpointTable
          rows={[
            ["POST", "/auth/signup", "Create account; async verification email; anti-enumerated."],
            ["POST", "/auth/login", "Authenticate; session or 2FA challenge on success."],
            ["POST", "/auth/logout", "Server-side invalidation; clears session + CSRF cookies."],
            ["POST", "/auth/verify", "Consume a single-use verification token."],
            ["POST", "/auth/password/reset-request", "Always 200; dispatches only for known accounts."],
            ["POST", "/auth/password/reset", "Consume reset token, set the new password, purge tokens + sessions."],
          ]}
        />
      </Section>
      <Section title="Sessions">
        <EndpointTable
          rows={[
            ["GET", "/auth/session", "Current session (64-char digest id, never the raw token)."],
            ["DELETE", "/auth/session", "Invalidate one session, idempotent."],
            ["GET", "/auth/sessions", "List active sessions with is_current."],
            ["DELETE", "/auth/sessions", "Bulk revocation for the user."],
            ["POST", "/auth/session/rotate", "Fresh ID, old one invalidated."],
          ]}
        />
      </Section>
      <Section title="OAuth">
        <EndpointTable
          rows={[
            ["GET", "/auth/oauth/{provider}", "Initiate flow; sets the signed state cookie."],
            ["GET/POST", "/auth/oauth/{provider}/callback", "Provider redirect target; CSRF-exempt for form_post."],
          ]}
        />
        <p>
          Providers: google, github, apple, microsoft, x, facebook, discord —
          each reachable under /auth and /api/auth alike.
        </p>
        <Callout variant="security" title="Callback exemption is narrow">
          <p>
            Only the OAuth callback paths skip Double Submit CSRF, because the
            provider posts from outside the session. Every other
            state-changing route — including all /api/auth aliases — stays
            wrapped.
          </p>
        </Callout>
      </Section>
      <Section title="TOTP">
        <EndpointTable
          rows={[
            ["POST", "/auth/totp/enroll", "Start enrollment; returns the otpauth URI."],
            ["POST", "/auth/totp/confirm", "Confirm with a fresh code; enables 2FA."],
            ["POST", "/auth/totp/verify", "Redeem challenge token + code for a session."],
            ["POST", "/auth/totp/backup", "Spend one single-use backup code for a session."],
            ["POST", "/auth/totp/disable", "Disable; needs fresh password or TOTP auth."],
            ["DELETE", "/auth/totp", "Alias of /auth/totp/disable."],
          ]}
        />
      </Section>
      <Section title="Alias paths (/api/auth)">
        <KeyTable
          rows={[
            ["1:1 aliases", "Every /auth route above maps to the same path under /api/auth, except the three renamed rows below."],
            ["/auth/verify → /api/auth/verify-email", "Consume a single-use verification token."],
            ["/auth/password/reset-request → /api/auth/request-password-reset", "Always 200; dispatches only for known accounts."],
            ["/auth/password/reset → /api/auth/reset-password", "Consume reset token, set the new password."],
          ]}
        />
      </Section>
      <Section title="Branching on errors">
        <p>
          WriteHTTP maps code to status for you; branch with errors.Is when
          the handler must react instead of just rendering.
        </p>
        <Code
          code={`if err := svc.Login(ctx, req); err != nil {
    if errors.Is(err, errors.ErrTwoFactorRequired) {
        // mint a challenge token; the session comes after /auth/totp/verify
        writeChallenge(w, userID)
        return
    }
    errors.WriteHTTP(w, err) // INVALID_CREDENTIALS → 401, timing-equalized
    return
}`}
        />
      </Section>
      <Section title="CSRF & rate-limit behavior">
        <KeyTable
          rows={[
            ["CSRF envelope", "All POST/DELETE above (minus OAuth callbacks) require the X-CSRF-Token header + cookie pair."],
            ["Bearer rule", "Authorization: Bearer [REDACTED] skip CSRF; cookie + X-Auth-Type: bearer together → 403."],
            ["Rate limits", "429 + Retry-After on exhaustion; login and TOTP budgets are independent dimensions."],
          ]}
        />
      </Section>
    </div>
  );
}
