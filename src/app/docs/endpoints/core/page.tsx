import Link from "next/link";
import {
  Callout,
  Code,
  EndpointTable,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
  StatusBadge,
} from "@/components";

export default function CoreEndpointsPage() {
  return (
    <div>
      <PageHeader
        kicker="Endpoint reference"
        title="Core & session endpoints"
        lede="Health, CSRF bootstrap, credential lifecycle, and session management routes. Only the /auth family is mounted: the /api/auth mirror and the /sessions shortcuts were removed and now return 404 NOT_FOUND."
      />

      <Section title="Route summary">
        <EndpointTable
          rows={[
            ["GET", "/health", "Liveness and database ping; /ready and /version are not mounted."],
            ["GET", "/auth/csrf", "Acquire or reuse Double Submit CSRF cookie and token."],
            ["POST", "/auth/signup", "Register account; anti-enumerated 200 response."],
            ["POST", "/auth/login", "Authenticate for cookie, bearer, or 2FA challenge."],
            ["POST", "/auth/verify", "Consume single-use 64-hex verification token."],
            ["POST", "/auth/verify/resend", "Rotate verification token; always generic 200."],
            ["POST", "/auth/password/reset-request", "Dispatch reset email for known accounts; always 200."],
            ["POST", "/auth/password/reset", "Consume reset token, update password, clear session cookie."],
            ["GET", "/auth/session", "Inspect current session digest and metadata (mounted when session handler + service are wired)."],
            ["DELETE", "/auth/session", "Invalidate current session and clear cookies (mounted when session handler + service are wired)."],
            ["POST", "/auth/logout", "Mounts SessionHandler.Logout when session handler + service are wired, or AuthHandler.Logout otherwise."],
            ["GET", "/auth/sessions", "List active sessions for the authenticated user (mounted when session handler + service are wired)."],
            ["DELETE", "/auth/sessions", "Invalidate all active sessions for the user (mounted when session handler + service are wired)."],
            ["POST", "/auth/session/rotate", "Rotate current session ID or bearer token (mounted when session handler + service are wired)."],
            ["GET", "/auth/verify/email", "Token-free landing shell; the token rides in the URL fragment."],
            ["GET", "/auth/password/reset", "Token-free landing shell; the token rides in the URL fragment."],
            ["GET", "/auth/email-link.js", "Shared pre-auth landing script for email links."],
          ]}
        />
        <Callout variant="warning" title="The /api/auth mirror and /sessions shortcuts are gone">
          <p>
            0.6.0 removed the 36 <code className="text-zinc-200">/api/auth/*</code>{" "}
            routes and the five legacy{" "}
            <code className="text-zinc-200">/sessions/*</code> shortcuts. Both
            families now return <code className="text-zinc-200">404 NOT_FOUND</code>.
            The <code className="text-zinc-200">/auth/*</code> paths, cookie
            names, and CSRF contracts are unchanged. See the release changelog
            for the removed routes.
          </p>
        </Callout>
      </Section>

      <Section title="Endpoint families" id="endpoint-families">
        <ul className="space-y-2">
          <li>
            <Link href="/docs/endpoints/oauth-totp" className="text-emerald-400 hover:underline">
              OAuth &amp; TOTP
            </Link>{" "}
            — provider redirect and callback exchange, plus authenticator enroll,
            confirm, verify, backup, and disable.
          </li>
          <li>
            <Link href="/docs/endpoints/passkeys" className="text-emerald-400 hover:underline">
              Passkeys
            </Link>{" "}
            — WebAuthn registration and login ceremonies, plus listing and
            deleting registered credentials.
          </li>
          <li>
            <Link href="/docs/endpoints/magic-links" className="text-emerald-400 hover:underline">
              Magic links
            </Link>{" "}
            — passwordless link initiation, landing shell, and verification.
          </li>
          <li>
            <Link href="/docs/endpoints/user" className="text-emerald-400 hover:underline">
              User
            </Link>{" "}
            — read, update, and delete the authenticated profile.
          </li>
          <li>
            <Link href="/docs/endpoints/audit-logs" className="text-emerald-400 hover:underline">
              Audit logs
            </Link>{" "}
            — paginated audit listing for the authenticated user.
          </li>
        </ul>
      </Section>

      <Section title="CSRF & wire error contracts">
        <KeyTable
          rows={[
            [
              "Pre-auth CSRF",
              "POST /auth/signup, /auth/login, /auth/verify, /auth/verify/resend, /auth/password/reset-request, and /auth/password/reset use PreAuthMiddleware (Double Submit cookie + X-CSRF-Token header). X-Auth-Type: bearer skips CSRF on pre-auth routes when no session cookie (sid) is present; Authorization: Bearer alone does not exempt pre-auth routes.",
            ],
            [
              "Authed CSRF",
              "Session mutation routes use CSRF middleware + RequireAuth. Authorization: Bearer skips CSRF unless X-Auth-Type: bearer is paired with a session cookie, which fails with 403 CSRF_TOKEN_INVALID.",
            ],
            [
              "Session error mapping",
              "Internal SESSION_NOT_FOUND and SESSION_EXPIRED sentinels map to 401 {\"code\":\"SESSION_INVALID\",\"message\":\"Session is invalid or has expired\"} on the wire.",
            ],
            [
              "500 sanitization",
              "All 500 responses serialize as {\"code\":\"INTERNAL_ERROR\",\"message\":\"internal server error\"} with no stack traces or cause details.",
            ],
          ]}
        />
      </Section>

      <Section title="GET /health" id="health">
        <p>
          Checks handler liveness and pings the backing database when wired via:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="text-zinc-200">handler.WithPinger(pinger Pinger)</code>
          </li>
          <li>
            <code className="text-zinc-200">handler.WithStore(pinger Pinger)</code>
          </li>
        </ul>
        <p>
          Both accept a <code className="text-zinc-200">handler.Pinger</code>;{" "}
          <code className="text-zinc-200">WithStore</code> only fills an unset{" "}
          <code className="text-zinc-200">Pinger</code>.{" "}
          <code className="text-zinc-200">/ready</code> and{" "}
          <code className="text-zinc-200">/version</code> are not mounted.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK" />
          <StatusBadge status={503} label="DATABASE_UNAVAILABLE" />
        </div>
        <JsonDrawer
          title="Health response"
          status={200}
          statusLabel="OK"
          data={{ status: "ok" }}
        />
        <JsonDrawer
          title="Database unavailable"
          status={503}
          statusLabel="DATABASE_UNAVAILABLE"
          data={{
            code: "DATABASE_UNAVAILABLE",
            message: "database unavailable",
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -i https://auth.example.com/health`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/health");
if (!res.ok) throw new Error(\`Health check failed: \${res.status}\`);
const data: { status: string } = await res.json();`,
            },
          ]}
        />
      </Section>

      <Section title="GET /auth/csrf" id="csrf">
        <p>
          Issues a 64-character hex Double Submit CSRF token and sets the{" "}
          <code className="text-zinc-200">csrf_token</code> cookie. If a valid
          cookie is already present, the existing token is reused. Responses
          include <code className="text-zinc-200">Cache-Control: no-store</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK (no-store)" />
        </div>
        <JsonDrawer
          title="CSRF token response"
          status={200}
          statusLabel="OK"
          data={{ csrf_token: "<64-hex>" }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -c cookies.txt https://auth.example.com/auth/csrf`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/csrf", { credentials: "include" });
const { csrf_token }: { csrf_token: string } = await res.json();`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/signup" id="signup">
        <p>
          Creates an account and dispatches an async verification email. Returns
          an anti-enumerated <code className="text-zinc-200">200</code> whether
          or not the email is already registered. Protected by{" "}
          <code className="text-zinc-200">PreAuthMiddleware</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="Anti-enumerated" />
          <StatusBadge status={400} label="INVALID_EMAIL / VALIDATION_ERROR" />
          <StatusBadge status={400} label="PASSWORD_TOO_SHORT / LONG / COMMON" />
          <StatusBadge status={429} label="RATE_LIMIT_EXCEEDED" />
        </div>
        <p>
          <code className="text-zinc-200">RATE_LIMIT_EXCEEDED</code> requires{" "}
          <code className="text-zinc-200">WithRateLimiters(ratelimit.RateLimiters&#123;Signup, SignupIP&#125;)</code>.
        </p>
        <JsonDrawer
          title="Request body"
          data={{ email: "user@example.com", password: "correct-horse-battery-staple" }}
        />
        <JsonDrawer
          title="Anti-enumerated response"
          status={200}
          statusLabel="OK"
          data={{ message: "if this email is new, a verification link has been sent" }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/signup \\
  -b cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"email":"user@example.com","password":"correct-horse-battery-staple"}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/signup", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": csrfToken,
  },
  body: JSON.stringify({ email, password }),
});`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/login" id="login">
        <p>
          Authenticates credentials and returns one of three{" "}
          <code className="text-zinc-200">200</code> shapes depending on{" "}
          <code className="text-zinc-200">X-Auth-Type: bearer</code> header and whether 2FA
          is enabled. Protected by{" "}
          <code className="text-zinc-200">PreAuthMiddleware</code>. Every
          outcome, including the cookie session, carries{" "}
          <code className="text-zinc-200">Cache-Control: no-store</code>. Email
          verification is required by default: a correct password on an
          unverified account returns the same generic{" "}
          <code className="text-zinc-200">401 INVALID_CREDENTIALS</code> as a
          wrong password or unknown account, with no session — verify first,
          then log in.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="Cookie / Bearer / 2FA" />
          <StatusBadge status={401} label="INVALID_CREDENTIALS" />
          <StatusBadge status={429} label="RATE_LIMIT_EXCEEDED" />
        </div>
        <p>
          <code className="text-zinc-200">RATE_LIMIT_EXCEEDED</code> requires{" "}
          <code className="text-zinc-200">WithRateLimiters(ratelimit.RateLimiters&#123;Login, LoginIP&#125;)</code>.
        </p>
        <JsonDrawer
          title="Request body"
          data={{ email: "user@example.com", password: "correct-horse-battery-staple" }}
        />
        <JsonDrawer
          title="Cookie session response (sets sid & csrf_token cookies)"
          status={200}
          statusLabel="Cookie"
          data={{
            user_id: "usr_01J...",
            csrf_token: "<64-hex>",
            message: "Login successful",
          }}
        />
        <JsonDrawer
          title="Bearer token response (Cache-Control: no-store)"
          status={200}
          statusLabel="Bearer"
          data={{
            user_id: "usr_01J...",
            token: "<opaque-bearer-token>",
            expires_at: "2026-12-03T01:00:00Z",
          }}
        />
        <JsonDrawer
          title="2FA challenge response (Cache-Control: no-store, private)"
          status={200}
          statusLabel="2FA"
          data={{
            two_factor_required: true,
            challenge_token: "<challenge-token>",
            expires_in: 600,
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `# Cookie session
curl -X POST https://auth.example.com/auth/login \\
  -b cookies.txt -c cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"email":"user@example.com","password":"correct-horse-battery-staple"}'

# Bearer token (no session cookie; X-Auth-Type: bearer skips pre-auth CSRF)
curl -X POST https://auth.example.com/auth/login \\
  -H "Content-Type: application/json" \\
  -H "X-Auth-Type: bearer" \\
  -d '{"email":"user@example.com","password":"correct-horse-battery-staple"}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/login", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": csrfToken,
  },
  body: JSON.stringify({ email, password }),
});
const data = await res.json();
if (data.two_factor_required) {
  // Redirect to TOTP prompt with data.challenge_token
}`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/verify" id="verify">
        <p>
          Consumes a single-use 64-character hex email verification token.
          Protected by <code className="text-zinc-200">PreAuthMiddleware</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK" />
          <StatusBadge status={400} label="INVALID_TOKEN" />
          <StatusBadge status={400} label="TOKEN_EXPIRED" />
        </div>
        <JsonDrawer title="Request body" data={{ token: "<64-hex>" }} />
        <JsonDrawer
          title="Verified response"
          status={200}
          statusLabel="OK"
          data={{ message: "email verified" }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/verify \\
  -b cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"token":"'"$VERIFY_TOKEN"'"}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/verify", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": csrfToken,
  },
  body: JSON.stringify({ token }),
});`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/verify/resend" id="verify-resend">
        <p>
          Rotates the verification token and re-sends the verification email
          for a still-unverified account. Protected by{" "}
          <code className="text-zinc-200">PreAuthMiddleware</code>.
          Dedicated account and IP rate limiters guard the route. The response
          is always the same generic <code className="text-zinc-200">200</code>{" "}
          — unknown, already-verified, and dispatch-failed addresses are
          indistinguishable.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="Generic success" />
          <StatusBadge status={429} label="RATE_LIMIT_EXCEEDED" />
        </div>
        <p>
          <code className="text-zinc-200">RATE_LIMIT_EXCEEDED</code> requires{" "}
          <code className="text-zinc-200">WithRateLimiters(ratelimit.RateLimiters&#123;Resend, ResendIP&#125;)</code>.
        </p>
        <JsonDrawer title="Request body" data={{ email: "user@example.com" }} />
        <JsonDrawer
          title="Generic response (all outcomes)"
          status={200}
          statusLabel="OK"
          data={{
            message:
              "if an account with that email exists and is unverified, a verification link has been sent",
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/verify/resend \\
  -b cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"email":"user@example.com"}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/verify/resend", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": csrfToken,
  },
  body: JSON.stringify({ email }),
});`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/password/reset-request" id="password-reset-request">
        <p>
          Requests a password reset email. Always returns{" "}
          <code className="text-zinc-200">200</code> to prevent account
          enumeration. Protected by{" "}
          <code className="text-zinc-200">PreAuthMiddleware</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="Anti-enumerated" />
          <StatusBadge status={429} label="RATE_LIMIT_EXCEEDED" />
        </div>
        <p>
          <code className="text-zinc-200">RATE_LIMIT_EXCEEDED</code> requires{" "}
          <code className="text-zinc-200">WithRateLimiters(ratelimit.RateLimiters&#123;Reset, ResetIP&#125;)</code>.
        </p>
        <JsonDrawer title="Request body" data={{ email: "user@example.com" }} />
        <JsonDrawer
          title="Reset request response"
          status={200}
          statusLabel="OK"
          data={{
            message:
              "if an account with that email exists, a password reset link has been sent",
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/password/reset-request \\
  -b cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"email":"user@example.com"}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/password/reset-request", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": csrfToken,
  },
  body: JSON.stringify({ email }),
});`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/password/reset" id="password-reset">
        <p>
          Consumes the 64-character hex reset token, updates the password,
          invalidates active sessions, and clears the session cookie. Protected
          by <code className="text-zinc-200">PreAuthMiddleware</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK" />
          <StatusBadge status={400} label="INVALID_TOKEN / TOKEN_EXPIRED" />
          <StatusBadge status={400} label="PASSWORD_TOO_SHORT / LONG / COMMON" />
        </div>
        <JsonDrawer
          title="Request body"
          data={{ token: "<64-hex>", new_password: "new-correct-horse-battery" }}
        />
        <JsonDrawer
          title="Password reset response"
          status={200}
          statusLabel="OK"
          data={{ message: "password reset successful" }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/password/reset \\
  -b cookies.txt -c cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"token":"'"$RESET_TOKEN"'","new_password":"new-correct-horse-battery"}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/password/reset", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": csrfToken,
  },
  body: JSON.stringify({ token, new_password: newPassword }),
});`,
            },
          ]}
        />
      </Section>

      <Section title="GET /auth/session" id="get-session">
        <p>
          Returns the authenticated session metadata using its 64-character hex
          SHA-256 digest (<code className="text-zinc-200">session_id</code>),
          never the raw token.
        </p>
        <p>
          Raw session tokens are never exposed via request-context accessors in
          v0.7.0 (use{" "}
          <code className="text-zinc-200">handler.SessionIDFromContext</code>{" "}
          for the session UUID).
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK" />
          <StatusBadge status={401} label="SESSION_INVALID" />
        </div>
        <JsonDrawer
          title="Current session response"
          status={200}
          statusLabel="OK"
          data={{
            session: {
              session_id: "<64-hex-sha256>",
              created_at: "2026-12-01T12:00:00Z",
              last_active_at: "2026-12-02T01:00:00Z",
              expires_at: "2026-12-08T12:00:00Z",
              session_type: "cookie",
            },
          }}
        />
        <JsonDrawer
          title="Missing or expired session"
          status={401}
          statusLabel="SESSION_INVALID"
          data={{
            code: "SESSION_INVALID",
            message: "Session is invalid or has expired",
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -b cookies.txt https://auth.example.com/auth/session`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/session", { credentials: "include" });
if (res.status === 401) {
  // {"code":"SESSION_INVALID","message":"Session is invalid or has expired"}
}`,
            },
          ]}
        />
      </Section>

      <Section title="DELETE /auth/session & POST /auth/logout" id="logout">
        <p>
          Invalidates the current session server-side and clears both the
          session and CSRF cookies.{" "}
          <code className="text-zinc-200">DELETE /auth/session</code> is
          idempotent: repeating it after the session is already gone is safe and
          still clears the cookies. When both session handler and session
          service are wired (<code className="text-zinc-200">h.sessHandler != nil &amp;&amp; h.sessionSvc != nil</code>),{" "}
          <code className="text-zinc-200">POST /auth/logout</code> mounts{" "}
          <code className="text-zinc-200">SessionHandler.Logout</code>; otherwise it mounts{" "}
          <code className="text-zinc-200">AuthHandler.Logout</code>, which is
          rate limited per IP and per user and sends{" "}
          <code className="text-zinc-200">Cache-Control: no-store</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK" />
          <StatusBadge status={500} label="INVALID_CONFIG (unconfigured)" />
          <StatusBadge status={401} label="SESSION_INVALID" />
          <StatusBadge status={403} label="CSRF_TOKEN_INVALID" />
        </div>
        <p>A fallback unconfigured handler fails closed:</p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="text-zinc-200">Auth.SessionHandler()</code> returns{" "}
            <code className="text-zinc-200">handler.NewSessionHandler(nil, nil)</code>{" "}
            when unconfigured.
          </li>
          <li>
            <code className="text-zinc-200">SessionHandler.Logout</code> checks{" "}
            <code className="text-zinc-200">h.sessionSvc == nil</code> first and
            returns <code className="text-zinc-200">500 INVALID_CONFIG</code> (
            <code className="text-zinc-200">autherr.CodeInvalidConfig</code>)
            without clearing cookies.
          </li>
          <li>
            A configured handler clears the session and CSRF cookies and returns{" "}
            <code className="text-zinc-200">200</code> even when no session is
            present.
          </li>
        </ul>
        <JsonDrawer
          title="Logout response"
          status={200}
          statusLabel="OK"
          data={{ message: "Logged out successfully" }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/logout \\
  -b cookies.txt -c cookies.txt \\
  -H "X-CSRF-Token: $CSRF_TOKEN"`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `await fetch("/auth/logout", {
  method: "POST",
  credentials: "include",
  headers: { "X-CSRF-Token": csrfToken },
});`,
            },
          ]}
        />
      </Section>

      <Section title="GET /auth/sessions" id="list-sessions">
        <p>
          Lists all active sessions for the authenticated user, marking the
          caller&apos;s session with{" "}
          <code className="text-zinc-200">is_current</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK" />
          <StatusBadge status={401} label="SESSION_INVALID" />
        </div>
        <JsonDrawer
          title="Sessions list response"
          status={200}
          statusLabel="OK"
          data={{
            sessions: [
              {
                session_id: "<64-hex-sha256>",
                created_at: "2026-12-01T12:00:00Z",
                last_active_at: "2026-12-02T01:00:00Z",
                expires_at: "2026-12-08T12:00:00Z",
                session_type: "cookie",
                is_current: true,
              },
              {
                session_id: "<64-hex-sha256>",
                created_at: "2026-11-30T18:30:00Z",
                last_active_at: "2026-12-01T08:05:10Z",
                expires_at: "2026-12-01T18:30:00Z",
                session_type: "bearer",
                is_current: false,
              },
            ],
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -b cookies.txt https://auth.example.com/auth/sessions`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/sessions", { credentials: "include" });
const { sessions } = await res.json();`,
            },
          ]}
        />
      </Section>

      <Section title="DELETE /auth/sessions" id="revoke-all-sessions">
        <p>
          Invalidates every active session belonging to the authenticated user.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK" />
          <StatusBadge status={500} label="INVALID_CONFIG (unconfigured)" />
          <StatusBadge status={401} label="SESSION_INVALID" />
          <StatusBadge status={403} label="CSRF_TOKEN_INVALID" />
        </div>
        <p>On the unconfigured fallback handler:</p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="text-zinc-200">InvalidateAllSessions</code> checks{" "}
            <code className="text-zinc-200">userID == uuid.Nil</code> first and
            returns <code className="text-zinc-200">401 SESSION_INVALID</code>{" "}
            (wire-normalized from{" "}
            <code className="text-zinc-200">ErrSessionNotFound</code>) when the
            user is missing.
          </li>
          <li>
            <code className="text-zinc-200">InvalidateAllSessions</code> then
            returns <code className="text-zinc-200">500 INVALID_CONFIG</code> (
            <code className="text-zinc-200">autherr.CodeInvalidConfig</code>)
            when <code className="text-zinc-200">sessionSvc == nil</code>.
          </li>
          <li>
            A configured handler invalidates every session, clears the session
            and CSRF cookies, and returns{" "}
            <code className="text-zinc-200">200</code>.
          </li>
        </ul>
        <JsonDrawer
          title="Bulk invalidation response"
          status={200}
          statusLabel="OK"
          data={{ message: "All sessions invalidated" }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X DELETE https://auth.example.com/auth/sessions \\
  -b cookies.txt -c cookies.txt \\
  -H "X-CSRF-Token: $CSRF_TOKEN"`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `await fetch("/auth/sessions", {
  method: "DELETE",
  credentials: "include",
  headers: { "X-CSRF-Token": csrfToken },
});`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/session/rotate" id="rotate-session">
        <p>
          Issues a fresh session identifier and invalidates the previous one.
          Cookie sessions receive updated <code className="text-zinc-200">sid</code>{" "}
          and <code className="text-zinc-200">csrf_token</code> cookies; bearer
          sessions receive a new token in the JSON body.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="Cookie / Bearer" />
          <StatusBadge status={401} label="SESSION_INVALID" />
          <StatusBadge status={403} label="CSRF_TOKEN_INVALID" />
        </div>
        <JsonDrawer
          title="Cookie rotation response"
          status={200}
          statusLabel="Cookie"
          data={{ message: "Session rotated successfully" }}
        />
        <JsonDrawer
          title="Bearer rotation response"
          status={200}
          statusLabel="Bearer"
          data={{
            token: "<new-opaque-bearer-token>",
            expires_at: "2026-12-09T01:00:00Z",
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `# Cookie session
curl -X POST https://auth.example.com/auth/session/rotate \\
  -b cookies.txt -c cookies.txt \\
  -H "X-CSRF-Token: $CSRF_TOKEN"

# Bearer session (CSRF-exempt)
curl -X POST https://auth.example.com/auth/session/rotate \\
  -H "Authorization: Bearer $BEARER_TOKEN"`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/session/rotate", {
  method: "POST",
  credentials: "include",
  headers: { "X-CSRF-Token": csrfToken },
});`,
            },
          ]}
        />
        <Callout variant="security" title="Bearer + cookie collision">
          <p>
            Sending <code className="text-zinc-200">X-Auth-Type: bearer</code>{" "}
            together with an active session cookie (<code className="text-zinc-200">sid</code>)
            is rejected with{" "}
            <code className="text-zinc-200">403 CSRF_TOKEN_INVALID</code>.
            On pre-auth routes, <code className="text-zinc-200">X-Auth-Type: bearer</code>{" "}
            skips CSRF only when no session cookie is present; on authed
            routes, use <code className="text-zinc-200">Authorization: Bearer</code>{" "}
            without session cookies for stateless clients.
          </p>
        </Callout>
      </Section>
    </div>
  );
}
