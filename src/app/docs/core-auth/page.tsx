import Link from "next/link";
import { Code, KeyTable, PageHeader, Section } from "@/components";

export default function CoreAuth() {
  return (
    <div>
      <PageHeader
        kicker="Concepts"
        title="Core auth"
        lede="Email/password signup, login, logout, verification, and password reset with Argon2id and anti-enumeration."
      />
      <Section title="Password security">
        <KeyTable
          rows={[
            ["Argon2id (m=65536, t=3, p=4)", "RFC 9106 low-memory params; PHC-encoded hashes."],
            ["Constant-time verify", "crypto/subtle comparison on every check."],
            ["Length 8–128 (runes)", "ASVS L1 policy; no forced complexity rules."],
            ["Top-3,000 blocklist", "Offline O(1) check at signup and reset."],
          ]}
        />
      </Section>
      <Section title="Tokens">
        <p>
          Verification and reset tokens are 32 CSPRNG bytes rendered as 64
          lowercase hex characters; only the SHA-256 digest is stored. Tokens
          are single-use — consumed with a DELETE on the digest hash — and a
          password change wipes all outstanding reset tokens for the user.
        </p>
      </Section>
      <Section title="Verifying and resetting">
        <Code
          code={`// POST /auth/verify — single-use: the token is consumed
// with a DELETE on its SHA-256 digest, so replay hits INVALID_TOKEN.
if err := svc.VerifyEmail(ctx, token); err != nil {
    errors.WriteHTTP(w, err) // INVALID_TOKEN / TOKEN_EXPIRED → 400
    return
}

// POST /auth/password/reset — consumes the token, sets the new
// password, and purges every other outstanding reset token.
if err := svc.ResetPassword(ctx, token, newPassword); err != nil {
    errors.WriteHTTP(w, err) // INVALID_TOKEN / PASSWORD_TOO_* → 400
    return
}`}
        />
      </Section>
      <Section title="Anti-enumeration">
        <p>
          Signup, login, and reset-request endpoints return identical success
          shapes whether or not the account exists, with dummy Argon2id work
          equalizing timing. USER_ALREADY_EXISTS stays an internal
          discriminant and is never leaked.
        </p>
      </Section>
      <Section title="Requesting a reset">
        <Code
          code={`// POST /auth/password/reset-request — always 200, even for unknown
// addresses. Dispatch happens only when the account exists.
if err := svc.RequestPasswordReset(ctx, email); err != nil {
    errors.WriteHTTP(w, err) // transport failure only; unknown email still 200
    return
}
// Response shape is identical either way: no oracle for attackers.`}
        />
      </Section>
      <Section title="Signing up and logging in">
        <Code
          code={`// Signup dispatches the verification email asynchronously.
if err := svc.SignUp(ctx, email, password); err != nil {
    errors.WriteHTTP(w, err) // INVALID_EMAIL, PASSWORD_TOO_*, blocklist hits → 400
}

// Login verifies credentials; the handler emits a 2FA challenge for TOTP users.
user, err := svc.Login(ctx, db.LoginRequest{Email: email, Password: password})
if err != nil {
    errors.WriteHTTP(w, err) // INVALID_CREDENTIALS → 401, timing-equalized
    return
}
// TOTP enrolled → handler returns {"two_factor_required": true, ...}; else it mints a session.`}
        />
      </Section>
      <Section title="Endpoints">
        <p>
          Every route below also exists under the /api/auth aliases — see{" "}
          <Link href="/docs/endpoints/core" className="text-emerald-300 hover:underline">
            endpoint reference
          </Link>
          .
        </p>
        <KeyTable
          rows={[
            ["POST /auth/signup", "Create account; async verification email."],
            ["POST /auth/login", "Authenticate; session or 2FA challenge."],
            ["POST /auth/logout", "Invalidate session and clear cookies."],
            ["POST /auth/verify", "Consume an email verification token."],
            ["POST /auth/password/reset-request", "Always 200; dispatches reset email if known."],
            ["POST /auth/password/reset", "Consume reset token and set the new password."],
          ]}
        />
      </Section>
    </div>
  );
}
