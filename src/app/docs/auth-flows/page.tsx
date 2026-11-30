import Link from "next/link";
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
        <p>
          The service layer only verifies credentials
          (auth.Service.Login takes a db.LoginRequest and returns the user);
          the TOTP challenge is emitted by the HTTP handler when the account
          has TOTP enrolled.
        </p>
        <Code
          tabs={[
            {
              label: "1 · Challenge",
              lang: "sh",
              code: `# POST /auth/login with valid credentials (TOTP enrolled) → 200:
# {"two_factor_required": true, "challenge_token": "<...>", "expires_in": 600}
curl -s -X POST localhost:8080/auth/login \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"you@example.com","password":"..."}'`,
            },
            {
              label: "2 · Verify",
              lang: "sh",
              code: `# Complete inside TOTP.ChallengeTokenTTL (10m), bounded by
# TOTP.MaxAttemptsPerWindow; excess attempts get 429 + Retry-After.
curl -s -X POST localhost:8080/auth/totp/verify \\
  -H 'Content-Type: application/json' \\
  -d '{"challenge_token":"<challenge>","code":"123456"}'
# → session cookie or bearer token, as usual`,
            },
            {
              label: "Go",
              code: `// Password check first — the handler emits the challenge
// only when the account has TOTP enrolled.
user, err := svc.Login(ctx, db.LoginRequest{Email: email, Password: password})
if err != nil {
    errors.WriteHTTP(w, err)
    return
}
// Complete inside TOTP.ChallengeTokenTTL (10m); attempts draw from
// TOTP.MaxAttemptsPerWindow, excess gets 429 + Retry-After.
if err := svc.VerifyTOTPChallenge(ctx, challenge, code); err != nil {
    // TOTP_CODE_REPLAYED → 400, TWO_FACTOR_TOKEN_EXPIRED → 401
    errors.WriteHTTP(w, err)
    return
}
// → issue the session cookie or bearer token, as usual.`,
            },
          ]}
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
      <Section title="Password reset end to end">
        <p>
          Request always returns 200 (no account oracle); the emailed token
          is single-use and consumed with a DELETE on its digest. A password
          change wipes outstanding reset tokens and every session via{" "}
          <code className="font-mono text-[13px] text-zinc-200">credential_version</code>.
        </p>
        <Code
          code={`// 1. POST /auth/password/reset-request {"email": ...} → always 200.
// 2. User clicks {BaseURL}/auth/password/reset?token={token}.
// 3. POST /auth/password/reset consumes it and sets the new password.
if err := svc.ResetPassword(ctx, token, newPassword); err != nil {
    errors.WriteHTTP(w, err) // INVALID_TOKEN / TOKEN_EXPIRED / PASSWORD_TOO_* → 400
    return
}`}
/>
      </Section>
      <Section title="Logout and revocation">
        <p>
          No refresh tokens exist — rotation is the renewal model. See{" "}
          <Link href="/docs/sessions" className="text-emerald-300 hover:underline">
            Sessions
          </Link>{" "}
          for which endpoint each goal needs.
        </p>
        <Code
          code={`// POST /auth/logout or DELETE /auth/session: single session.
if err := svc.InvalidateSession(ctx, rawID); err != nil {
    errors.WriteHTTP(w, err)
}

// DELETE /auth/sessions: every session for the user.
if err := svc.InvalidateAllUserSessions(ctx, userID); err != nil {
    errors.WriteHTTP(w, err)
}

// POST /auth/session/rotate: fresh ID on privilege escalation
// (pass the raw 32-hex transport token, never sess.IDHash).
newSess, newRawID, err := svc.RotateSession(ctx, rawID, ip, userAgent)`}
        />
      </Section>
    </div>
  );
}
