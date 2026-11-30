import { Callout, Code, EndpointTable, KeyTable, PageHeader, Section } from "@/components";

export default function Totp() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="TOTP / 2FA"
        lede="RFC 6238 time-based codes with AES-256-GCM secrets, Argon2id backup codes, dual-key rate limits, short-lived challenge tokens, and replay-proof verification."
      />
      <Section title="Parameters">
        <KeyTable
          rows={[
            ["RFC 6238 codes", "HMAC-SHA1, 30-second step, ±1 step tolerance, 6 decimal digits."],
            ["Secrets at rest", "AES-256-GCM with a fresh CSPRNG nonce per encryption; never logged."],
            ["Backup codes", "10 single-use codes, 8 uppercase alphanumerics, Argon2id-hashed; consumed atomically."],
            ["Verified-email prerequisite", "Enrollment requires a verified address (EMAIL_NOT_VERIFIED otherwise)."],
            ["Disable rule", "Fresh authentication: password OR a valid TOTP code."],
          ]}
        />
      </Section>
      <Section title="Login interception">
        <p>
          When a 2FA-enabled user passes the password check, login returns no
          session — instead a short-lived 32-byte challenge token (SHA-256
          stored, 10-minute TTL). Validation and consumption are decoupled and
          the token is hard-deleted on success or exhaustion.
        </p>
        <Code
          code={`// POST /auth/login for a 2FA user:
{"two_factor_required": true, "challenge_token": "<32-byte hex>"}

// Complete the login:
await fetch("/auth/totp/verify", {
  method: "POST",
  headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf },
  body: JSON.stringify({ challenge_token: challenge, code: "123456" }),
}); // → session cookie or bearer token, as usual`}
          lang="js"
        />
      </Section>
      <Section title="Lifecycle walkthrough">
        <p>
          Every call below is authenticated (session cookie or bearer) plus
          the CSRF header where the route requires it. Codes come from the
          authenticator app seeded by the enroll URI.
        </p>
        <Code
          tabs={[
            {
              label: "Enroll",
              lang: "sh",
              code: `# POST /auth/totp/enroll → 200 {"otpauth_url": "otpauth://totp/..."}
# Scan the URI, then confirm with a fresh code.
curl -s -X POST localhost:8080/auth/totp/enroll -b jar.txt \\
  -H "X-CSRF-Token: $CSRF"`,
            },
            {
              label: "Confirm",
              lang: "sh",
              code: `# POST /auth/totp/confirm enables 2FA on first valid code.
curl -s -X POST localhost:8080/auth/totp/confirm -b jar.txt \\
  -H 'Content-Type: application/json' -H "X-CSRF-Token: $CSRF" \\
  -d '{"code":"123456"}'`,
            },
            {
              label: "Verify",
              lang: "sh",
              code: `# POST /auth/totp/verify redeems challenge + code for a session.
# Replay or expiry → 400 TOTP_CODE_REPLAYED / 401 TWO_FACTOR_TOKEN_EXPIRED.
curl -s -X POST localhost:8080/auth/totp/verify \\
  -H 'Content-Type: application/json' \\
  -d '{"challenge_token":"<challenge>","code":"123456"}'`,
            },
            {
              label: "Backup",
              lang: "sh",
              code: `# One backup code buys exactly one session, then burns.
curl -s -X POST localhost:8080/auth/totp/backup \\
  -H 'Content-Type: application/json' \\
  -d '{"challenge_token":"<challenge>","backup_code":"ABCD1234"}'`,
            },
            {
              label: "Disable",
              lang: "sh",
              code: `# Needs fresh auth: a password re-check or a valid TOTP code.
curl -s -X POST localhost:8080/auth/totp/disable -b jar.txt \\
  -H 'Content-Type: application/json' -H "X-CSRF-Token: $CSRF" \\
  -d '{"code":"123456"}'`,
            },
          ]}
        />
        <Code
          code={`// Same lifecycle in Go: every step is authenticated (RequireAuth)
// plus the CSRF header where the route requires it.
// Enroll returns the otpauth URI; the first valid code enables 2FA.
uri, err := svc.BeginTOTPEnrollment(ctx, userID) // EMAIL_NOT_VERIFIED → 403
if err != nil {
    errors.WriteHTTP(w, err)
    return
}
if err := svc.ConfirmTOTPEnrollment(ctx, userID, code); err != nil {
    errors.WriteHTTP(w, err) // TOTP_CODE_INVALID → 400
    return
}

// Verify consumes the short-lived challenge: success and exhaustion
// both hard-delete the token, and each code works exactly once.
if err := svc.VerifyTOTPChallenge(ctx, challenge, code); err != nil {
    // TOTP_CODE_REPLAYED → 400, TWO_FACTOR_TOKEN_EXPIRED → 401
    errors.WriteHTTP(w, err)
    return
}
// A backup code buys exactly one session, then burns atomically.
if err := svc.RedeemTOTPBackupCode(ctx, challenge, backupCode); err != nil {
    errors.WriteHTTP(w, err) // TOTP_BACKUP_CODE_INVALID → 400
    return
}

// Verify before privileged work: dual-key budget first, TTL window second.
if !lim.Allow(ratelimit.IPKey(r)) || !lim.Allow(ratelimit.AccountKey(userID)) {
    ratelimit.WriteRateLimitError(w, retryAfter) // 429 + Retry-After
    return
}
// Disable needs fresh auth — a password re-check or a valid TOTP code.
if err := svc.DisableTOTP(ctx, userID, code); err != nil {
    errors.WriteHTTP(w, err)
}`}
        />
      </Section>
      <Section title="Rate limits and replay">
        <KeyTable
          rows={[
            ["Dual keys", "totp:ip:<ip> and totp:user:<user_id>, independent from login budgets."],
            ["Replay table", "totp_used_codes with UNIQUE(user_id, code_hash) plus a 300s TTL pruner; concurrent reuse collapses to one success."],
          ]}
        />
        <Callout variant="warning" title="One code, one session">
          <p>
            Five concurrent verifications of the same code yield exactly one
            200 and four 400 TOTP_CODE_REPLAYED responses — enforced in the
            database, not in process memory.
          </p>
        </Callout>
      </Section>
      <Section title="Endpoints">
        <EndpointTable
          rows={[
            ["POST", "/auth/totp/enroll", "Start enrollment; returns the otpauth provisioning URI."],
            ["POST", "/auth/totp/confirm", "Confirm with a fresh code; enables 2FA."],
            ["POST", "/auth/totp/verify", "Redeem a challenge token + code for a session."],
            ["POST", "/auth/totp/backup", "Spend one backup code for a session."],
            ["POST", "/auth/totp/disable", "Disable; requires fresh password or TOTP auth."],
            ["DELETE", "/auth/totp", "Alias of /auth/totp/disable."],
          ]}
        />
        <p>All six exist under the /api/auth/* aliases with CSRF + RequireAuth as specified.</p>
      </Section>
      <Section title="Errors">
        <EndpointTable
          rows={[
            ["400", "TOTP_CODE_INVALID", "Wrong code or outside the ±1-step window."],
            ["400", "TOTP_CODE_REPLAYED", "Code already consumed."],
            ["400", "TOTP_BACKUP_CODE_INVALID", "Unknown or already-spent backup code."],
            ["401", "TWO_FACTOR_REQUIRED", "Password passed; challenge token needed."],
            ["401", "TWO_FACTOR_TOKEN_INVALID", "Unknown or tampered challenge token."],
            ["401", "TWO_FACTOR_TOKEN_EXPIRED", "Challenge older than 10 minutes."],
            ["403", "EMAIL_NOT_VERIFIED", "Enrollment attempted before verification."],
            ["429", "TOTP_RATE_LIMIT_EXCEEDED", "Dual-key TOTP budget exhausted."],
          ]}
        />
      </Section>
    </div>
  );
}
