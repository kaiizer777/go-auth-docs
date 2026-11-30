import { Callout, Code, KeyTable, PageHeader, Section } from "@/components";

export default function AuthFlows() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="Auth flows"
        lede="End-to-end signup, verification, login, session, logout, TOTP challenge, and OAuth callback flows."
      />
      <Section title="Signup to session">
        <KeyTable
          rows={[
            ["POST /auth/signup", "Create account; verification email dispatched asynchronously."],
            ["POST /auth/verify", "Consume the single-use verification token."],
            ["POST /auth/login", "Authenticate; returns a session or a 2FA challenge."],
            ["GET /auth/session", "Current session; session_id is the stored digest, never the raw token."],
            ["POST /auth/logout", "Server-side invalidation plus cookie clearance."],
          ]}
        />
      </Section>
      <Section title="Login with a TOTP challenge">
        <Code
          code={`// Login returns a session, or a challenge for TOTP-enrolled users.\nsess, challenge, err := svc.Login(ctx, email, password, ip, ua)\nif err != nil {\n    errors.WriteHTTP(w, err) // INVALID_CREDENTIALS → 401\n    return\n}\nif challenge != nil {\n    // Wire shape: {"two_factor_required": true, "challenge_token": "...", "expires_in": <ttlSeconds>}\n    // Verify with the challenge token inside TOTP.ChallengeTokenTTL (10m default),\n    // bounded by TOTP.MaxAttemptsPerWindow.\n    return\n}`}
        />
        <Callout variant="warning" title="Challenge tokens expire">
          <p>
            Complete verification inside TOTP.ChallengeTokenTTL (10 minutes by
            default). Attempts are rate-limited per TOTP.MaxAttemptsPerWindow;
            excess attempts get 429 with Retry-After.
          </p>
        </Callout>
      </Section>
      <Section title="OAuth callback to session">
        <p>
          OAuth login ends in a regular session: the provider callback links or
          creates the account, then issues the same cookie or bearer session a
          password login would. The callback route is exempt from CSRF like
          other pre-auth entry points; session transport binding applies from
          there on.
        </p>
      </Section>
      <Section title="Logout and revocation">
        <Code
          code={`// Single session.\nif err := svc.InvalidateSession(ctx, rawID); err != nil {\n    errors.WriteHTTP(w, err)\n}\n\n// Every session for the user.\nif err := svc.InvalidateAllUserSessions(ctx, userID); err != nil {\n    errors.WriteHTTP(w, err)\n}`}
        />
      </Section>
    </div>
  );
}
