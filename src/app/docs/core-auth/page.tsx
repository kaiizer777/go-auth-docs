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
          Delivery is exclusively via the configured email dispatcher: service
          methods return no token. Email links carry the token in the URL
          fragment and the bundled{" "}
          <code className="font-mono text-[13px] text-zinc-200">/auth/email-link.js</code>{" "}
          completes the exchange; pre-upgrade query-param links are no longer
          read and old tokens expire within their lifetime (default 30
          minutes).
        </p>
      </Section>
      <Section title="Verifying and resetting">
        <Code
          code={`// POST /auth/verify — single-use: the token is consumed
// with a DELETE on its SHA-256 digest, so replay fails.
if _, err := svc.VerifyEmail(ctx, auth.VerifyEmailRequest{Token: token}); err != nil {
    autherr.WriteJSON(w, err) // invalid or expired token → 400
    return
}

// POST /auth/password/reset — consumes the token, sets the new
// password, and purges every other outstanding reset token.
if _, err := svc.ResetPassword(ctx, auth.PasswordResetConfirmRequest{Token: token, NewPassword: newPassword}); err != nil {
    autherr.WriteJSON(w, err) // invalid token or password policy failure → 400
    return
}`}
        />
      </Section>
      <Section title="Anti-enumeration">
        <p>
          Signup, login, and reset-request endpoints return identical success
          shapes whether or not the account exists, with dummy Argon2id work
          equalizing timing.{" "}
          <code className="font-mono text-[13px] text-zinc-200">autherr.CodeEmailAlreadyExists</code>{" "}
          stays an internal discriminant and is never leaked. Registering an
          existing address is a silent no-op returning the generic
          new-registration response — it never mutates the account — and{" "}
          <code className="font-mono text-[13px] text-zinc-200">Signup</code>{" "}
          enforces a 100 ms minimum response floor (unless the context is
          cancelled).{" "}
          <code className="font-mono text-[13px] text-zinc-200">RequestPasswordReset</code>{" "}
          performs equal transaction work (row lock, token delete/generate,
          index lookup) on the unknown-email branch to blunt enumeration
          timing.
        </p>
        <p>
          Email verification is required for password login by default:{" "}
          <code className="font-mono text-[13px] text-zinc-200">DefaultConfig()</code>{" "}
          sets{" "}
          <code className="font-mono text-[13px] text-zinc-200">Password.DisableEmailVerification: false</code>
          , so a correct password on an unverified account still yields no
          session. Setting it to{" "}
          <code className="font-mono text-[13px] text-zinc-200">true</code>{" "}
          opts out and is honored, but logs a warning at startup.
        </p>
      </Section>
      <Section title="Requesting a reset">
        <Code
          code={`// POST /auth/password/reset-request — always 200, even for unknown
// addresses. Dispatch happens only when the account exists.
if err := svc.RequestPasswordReset(ctx, auth.PasswordResetRequest{Email: email}); err != nil {
    autherr.WriteJSON(w, err) // transport failure only; unknown email still 200
    return
}
// Response shape is identical either way: no oracle for attackers.`}
        />
      </Section>
      <Section title="Signing up and logging in">
        <Code
          code={`// Signup dispatches the verification email asynchronously via the
// configured dispatcher and returns the created profile view.
if _, err := svc.Signup(ctx, auth.SignupRequest{Email: email, Password: password}); err != nil {
    autherr.WriteJSON(w, err) // e.g. autherr.CodeInvalidEmail, blocklist hits → 400
}

// Login verifies credentials; the handler emits a 2FA challenge for TOTP users.
user, err := svc.Login(ctx, auth.LoginRequest{Email: email, Password: password})
if err != nil {
    autherr.WriteJSON(w, err) // invalid credentials → 401, timing-equalized
    return
}
// TOTP enrolled → handler returns {"two_factor_required": true, ...}; else it mints a session.`}
        />
        <p>
          The shared{" "}
          <code className="font-mono text-[13px] text-zinc-200">decodeJSON</code>{" "}
          request decoder now rejects JSON bodies with undeclared fields with a
          validation error, so every handler using it (auth, magic link, TOTP)
          applies strict field checking.
        </p>
      </Section>
      <Section title="Facade (goauth.Auth)">
        <p>
          The top-level{" "}
          <code className="font-mono text-[13px] text-zinc-200">goauth.Auth</code>{" "}
          facade wires services, an async email dispatcher, and HTTP handlers
          from{" "}
          <code className="font-mono text-[13px] text-zinc-200">goauth.NewWithStore(store, cfg, opts...)</code>
          .
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">store</code> is
            a{" "}
            <code className="font-mono text-[13px] text-zinc-200">db.CoreStore</code>;
            a nil store returns{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.CodeInvalidConfig</code>.
          </li>
          <li>
            A store missing an enabled feature&apos;s optional capability bundle
            fails boot with{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.CodeDatabaseError</code>.
          </li>
          <li>
            Configuration is validated with{" "}
            <code className="font-mono text-[13px] text-zinc-200">cfg.ValidateForExternalStore()</code>.
          </li>
        </ul>
        <p>
          All{" "}
          <code className="font-mono text-[13px] text-zinc-200">Auth</code>{" "}
          fields are unexported in v0.7.0. Access them via these methods:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">Handler()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">AuthService()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">SessionService()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">UserService()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">AuditService()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">PasskeyService()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">MagicLinkService()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">SessionHandler()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">OAuthService()</code>, and{" "}
            <code className="font-mono text-[13px] text-zinc-200">TOTPService()</code>.
          </li>
          <li>
            Every accessor returns a fail-closed stub returning{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.CodeInvalidConfig</code>{" "}
            instead of nil when unconfigured or disabled (
            <code className="font-mono text-[13px] text-zinc-200">SessionHandler()</code>{" "}
            returns{" "}
            <code className="font-mono text-[13px] text-zinc-200">handler.NewSessionHandler(nil, nil)</code>).
          </li>
          <li>
            Pass{" "}
            <code className="font-mono text-[13px] text-zinc-200">goauth.Option</code>{" "}
            values{" "}
            <code className="font-mono text-[13px] text-zinc-200">WithOAuthProvider(oauth.Provider)</code>{" "}
            or{" "}
            <code className="font-mono text-[13px] text-zinc-200">WithOAuthRegistry(oauth.Registry)</code>{" "}
            to{" "}
            <code className="font-mono text-[13px] text-zinc-200">NewWithStore</code>.
          </li>
        </ul>
        <Code
          code={`auth, err := goauth.NewWithStore(
    store,
    cfg,
    goauth.WithOAuthProvider(googleProvider),
)
if err != nil {
    log.Fatal(err)
}
defer auth.Close()

totpSvc := auth.TOTPService()   // fail-closed if TOTP is unconfigured
oauthSvc := auth.OAuthService() // fail-closed if OAuth is unconfigured`}
        />
      </Section>
      <Section title="Endpoints">
        <p>
          The /api/auth mirror was removed: these /auth paths are the only
          mounted routes, and the old alias paths now return{" "}
          <code className="font-mono text-[13px] text-zinc-200">404 NOT_FOUND</code>
          . See{" "}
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
