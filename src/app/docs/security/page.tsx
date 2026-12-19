import Link from "next/link";
import { Callout, Code, EndpointTable, KeyTable, PageHeader, Section } from "@/components";

export default function Security() {
  return (
    <div>
      <PageHeader
        kicker="Concepts"
        title="Security baseline"
        lede="ASVS L1 cross-cutting defenses: security headers on every response, Double Submit CSRF on every state-changing route, dual-dimension rate limiting, and zero-leak audit logging."
      />
      <Section title="Security headers">
        <p>
          The headers middleware wraps the whole router, so preflights, 404s,
          and 405s carry the same baseline. Downstream handlers cannot strip
          them.
        </p>
        <KeyTable
          rows={[
            ["X-Content-Type-Options: nosniff", "Blocks MIME sniffing."],
            ["X-Frame-Options: DENY", "Configurable to SAMEORIGIN; default DENY."],
            ["Referrer-Policy", "Default strict-origin-when-cross-origin."],
            ["Content-Security-Policy", "Default default-src 'self'; frame-ancestors 'none'."],
            ["Strict-Transport-Security", "Only over TLS (active r.TLS or X-Forwarded-Proto: https); never on cleartext per RFC 6797."],
          ]}
        />
        <p>
          <code>SecurityHeaders.DisableHSTS</code> and{" "}
          <code>DisableHSTSIncludeSubdomains</code> default to{" "}
          <code>false</code> (emits HSTS with <code>includeSubDomains</code>).
        </p>
        <Code
          code={`// Outermost wrapper: headers survive CORS, 404s, and preflights.
h := handler.SecurityHeaders(&cfg)(handler.CORS(cfg)(mux))`}
        />
        <Callout variant="security" title="Fail-closed services & config validation">
          <p>
            In <code>v0.3.0</code>, error helpers live in{" "}
            <code>github.com/kaiizer777/go-auth/autherr</code> (replacing{" "}
            <code>errors</code>). <code>Auth.OAuthService()</code> and{" "}
            <code>Auth.TOTPService()</code> return fail-closed unconfigured
            implementations (<code>autherr.CodeInvalidConfig</code>) instead of{" "}
            <code>nil</code> when disabled, and standalone external-store
            configs validate via <code>cfg.ValidateForExternalStore()</code>.
          </p>
        </Callout>
      </Section>
      <Section title="CSRF (Double Submit Cookie)">
        <KeyTable
          rows={[
            ["Token", "32 CSPRNG bytes, hex-encoded; constant-time compared."],
            ["GET /auth/csrf", "Pre-auth acquisition; reuses a valid cookie to avoid multi-tab overwrites."],
            ["Cookie contract", "HttpOnly: false, Path /, SameSite: Strict, MaxAge 24h (CSRF.CookieMaxAge)."],
            ["Logout", "Clears the CSRF cookie alongside the session cookie."],
          ]}
        />
        <Callout variant="warning" title="Covered routes">
          <p>
            Every state-changing core-auth route is wrapped on its canonical
            path: signup, login, verify, password reset-request/reset. The
            /api/auth/* aliases no longer exist in 0.6.0. OAuth callbacks are
            exempt (Apple posts form_post from outside the session).
          </p>
        </Callout>
        <KeyTable
          rows={[
            ["Safe methods exempt", "GET, HEAD, OPTIONS, TRACE skip verification and auto-initialize the cookie."],
            ["Bearer requests exempt", "Authorization: Bearer calls carry their own credential."],
            ["X-Auth-Type: bearer", "Exempt only with no session cookie present; cookie + bearer flag together → 403 CSRF_TOKEN_INVALID."],
            ["Origin/Referer check", "Unsafe requests reject a present Origin, or the Referer-derived origin when Origin is absent, that matches neither AllowedOrigins nor the request host."],
            ["Auth before CSRF", "Protected routes authenticate first, so an unauthenticated request gets the authentication failure instead of a CSRF error."],
          ]}
        />
      </Section>
      <Section title="Rate limiting">
        <KeyTable
          rows={[
            ["Sliding window, dual keys", "ratelimit.IPKey and AccountKey tracked independently; exhaustion in one dimension never bleeds into the other."],
            ["429 + Retry-After", "RFC 7231 header on every rejection; non-blocking janitor prunes windows."],
            ["TOTP has its own limiter", "totp:ip: / totp:user: keys, separate from login budgets."],
          ]}
        />
        <p>
          Configure custom limiter instances through{" "}
          <code>WithRateLimiters(ratelimit.RateLimiters&#123;...&#125;)</code>,
          which has 24 independent fields:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>Login</code>
          </li>
          <li>
            <code>LoginIP</code>
          </li>
          <li>
            <code>Signup</code>
          </li>
          <li>
            <code>SignupIP</code>
          </li>
          <li>
            <code>Reset</code>
          </li>
          <li>
            <code>ResetIP</code>
          </li>
          <li>
            <code>Resend</code>
          </li>
          <li>
            <code>ResendIP</code>
          </li>
          <li>
            <code>Profile</code>
          </li>
          <li>
            <code>ProfileIP</code>
          </li>
          <li>
            <code>Delete</code>
          </li>
          <li>
            <code>DeleteIP</code>
          </li>
          <li>
            <code>Session</code>
          </li>
          <li>
            <code>SessionIP</code>
          </li>
          <li>
            <code>Logout</code>
          </li>
          <li>
            <code>LogoutIP</code>
          </li>
          <li>
            <code>OAuthIP</code>
          </li>
          <li>
            <code>TOTP</code>
          </li>
          <li>
            <code>MagicLink</code>
          </li>
          <li>
            <code>MagicLinkIP</code>
          </li>
          <li>
            <code>PasskeyRegister</code>
          </li>
          <li>
            <code>PasskeyRegisterIP</code>
          </li>
          <li>
            <code>Audit</code>
          </li>
          <li>
            <code>AuditIP</code>
          </li>
        </ul>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            Nil fields keep the library default limiter at the root{" "}
            <code>goauth</code> layer but leave the matching endpoint
            unthrottled at the standalone <code>handler</code> layer (nil
            Session/SessionIP keep a pre-attached SessionHandler&apos;s
            limiters).
          </li>
          <li>
            Repeated root calls compose field by field; a second{" "}
            <code>handler.WithRateLimiters</code> call wholly replaces the
            first.
          </li>
          <li>Custom limiters are caller-owned.</li>
        </ul>
      </Section>
      <Section title="Wiring rate limits">
        <Code
          code={`// Independent budgets per dimension: one attacker's IP burn
// never locks out the legitimate account holder, and vice versa.
loginLimiter := ratelimit.NewLimiter(15*time.Minute, 20)

if !loginLimiter.Allow(ratelimit.IPKey(clientIP)) {
    ratelimit.WriteRateLimitError(w, time.Minute) // 429 + Retry-After
    return
}
if !loginLimiter.Allow(ratelimit.AccountKey(email)) {
    ratelimit.WriteRateLimitError(w, time.Minute) // same envelope, other dimension
    return
}`}
        />
        <Code
          lang="go"
          code={`auth, err := goauth.NewWithStore(store, cfg,
    goauth.WithRateLimiters(ratelimit.RateLimiters{
        Login:   ratelimit.NewLimiter(15*time.Minute, 10),
        LoginIP: ratelimit.NewLimiter(15*time.Minute, 100),
    }),
)
if err != nil {
    log.Fatal(err)
}
defer auth.Close() // custom limiters remain caller-owned`}
        />
      </Section>
      <Section title="Audit logging (zero-leak)">
        <p>
          Structured slog events fire at the handler layer: signup_attempt,
          signup_success, login_success, login_failure, logout,
          email_verification_attempt, email_verified, password_reset_request,
          password_changed, rate_limit_exceeded, csrf_violation. Raw tokens,
          passwords, hashes, session IDs, CSRF tokens, and sensitive headers
          (Authorization, Cookie, Set-Cookie) never enter logs or error
          payloads — enforced by an automated leak test. Persisted security
          audit entries are served by{" "}
          <code className="font-mono text-[13px] text-zinc-200">GET /auth/audit-logs</code>{" "}
          (see{" "}
          <Link href="/docs/audit-logs" className="text-emerald-300 hover:underline">
            audit logs
          </Link>
          ).
        </p>
      </Section>
      <Section title="Reading a CSRF token">
        <Code
          code={`// 1. Browser clients fetch a token before mutating.
const { csrf_token } = await (await fetch("/auth/csrf")).json();

// 2. Send it back as the X-CSRF-Token header with credentials.
await fetch("/auth/login", {
  method: "POST",
  credentials: "include",
  headers: { "Content-Type": "application/json", "X-CSRF-Token": csrf_token },
  body: JSON.stringify({ email, password }),
});`}
          lang="js"
        />
      </Section>
      <Section title="Errors">
        <EndpointTable
          rows={[
            ["403", "CSRF_TOKEN_MISSING", "State-changing request without a token."],
            ["403", "CSRF_TOKEN_INVALID", "Mismatch, tampered token, or cookie + bearer-flag ambiguity."],
            ["429", "RATE_LIMIT_EXCEEDED", "Window exhausted; honor Retry-After."],
          ]}
        />
      </Section>
    </div>
  );
}
