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

export default function OAuthTOTPEndpointsPage() {
  return (
    <div>
      <PageHeader
        kicker="Endpoint reference"
        title="OAuth & TOTP endpoints"
        lede="OAuth 2.0 / OIDC provider flows and TOTP two-factor authentication lifecycle routes. These routes are mounted on /auth only."
      />

      <Section title="Route summary">
        <EndpointTable
          rows={[
            ["GET", "/auth/oauth/{provider}", "Initiate OAuth flow; sets signed state cookie and redirects (302). Returns 404 NOT_FOUND when OAuth is unmounted."],
            ["GET/POST", "/auth/oauth/{provider}/callback", "Provider callback (CSRF-exempt); redirect, JSON cookie, or bearer. Returns 404 NOT_FOUND when OAuth is unmounted."],
            ["POST", "/auth/totp/enroll", "Authed + CSRF; generate secret, otpauth URI, and QR code. Returns 404 NOT_FOUND when TOTP is unconfigured."],
            ["POST", "/auth/totp/confirm", "Authed + CSRF; verify initial TOTP code and issue backup codes. Returns 404 NOT_FOUND when TOTP is unconfigured."],
            ["GET", "/auth/totp/status", "Authed; return whether TOTP 2FA is enabled. Returns 404 NOT_FOUND when TOTP is unconfigured."],
            ["POST / DELETE", "/auth/totp/disable, /auth/totp", "Authed + CSRF; verify password + TOTP code and disable 2FA. Returns 404 NOT_FOUND when TOTP is unconfigured."],
            ["POST", "/auth/totp/verify", "Pre-auth + CSRF; redeem login challenge token + TOTP code. Returns 404 NOT_FOUND when TOTP is unconfigured."],
            ["POST", "/auth/totp/backup, /auth/totp/backup-code", "Pre-auth + CSRF; redeem login challenge token + backup code (both paths are canonical). Returns 404 NOT_FOUND when TOTP is unconfigured."],
          ]}
        />
        <p>
          These routes are mounted on <code className="text-zinc-200">/auth</code>{" "}
          only; the old <code className="text-zinc-200">/api/auth/*</code>{" "}
          aliases return 404 in 0.6.0.
        </p>
        <p>
          Configure OAuth and TOTP rate limits through{" "}
          <code className="text-zinc-200">
            WithRateLimiters(ratelimit.RateLimiters&#123;OAuthIP, TOTP&#125;)
          </code>{" "}
          on <code className="text-zinc-200">goauth</code> or the standalone{" "}
          <code className="text-zinc-200">handler</code>; see the{" "}
          <Link href="/docs/rate-limiting" className="text-emerald-300 hover:underline">
            rate limiting reference
          </Link>
          .
        </p>
      </Section>

      <Section title="GET /auth/oauth/{provider}" id="oauth-start">
        <p>
          Starts an OAuth 2.0 / OIDC authorization flow by setting a signed
          state cookie and issuing a <code className="text-zinc-200">302</code>{" "}
          redirect to the provider. Supported providers:{" "}
          <code className="text-zinc-200">google</code>,{" "}
          <code className="text-zinc-200">github</code>,{" "}
          <code className="text-zinc-200">apple</code>,{" "}
          <code className="text-zinc-200">microsoft</code>,{" "}
          <code className="text-zinc-200">x</code>,{" "}
          <code className="text-zinc-200">facebook</code>, and{" "}
          <code className="text-zinc-200">discord</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={302} label="Redirect to provider" />
          <StatusBadge status={404} label="OAUTH_PROVIDER_NOT_FOUND" />
          <StatusBadge status={429} label="RATE_LIMIT_EXCEEDED" />
        </div>
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -i -c cookies.txt "https://auth.example.com/auth/oauth/google"`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `// Top-level navigation so the browser follows the 302 and stores the state cookie
window.location.assign("/auth/oauth/google");`,
            },
          ]}
        />
      </Section>

      <Section title="GET/POST /auth/oauth/{provider}/callback" id="oauth-callback">
        <p>
          Handles the authorization code (or Apple{" "}
          <code className="text-zinc-200">form_post</code>) callback from the
          provider. Supports three response modes: browser redirect, JSON cookie
          session (<code className="text-zinc-200">Accept: application/json</code>),
          or bearer token (<code className="text-zinc-200">X-Auth-Type: bearer</code>{" "}
          header).
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={302} label="Browser redirect" />
          <StatusBadge status={200} label="JSON / Bearer (no-store)" />
          <StatusBadge status={400} label="OAUTH_CODE_INVALID / EMAIL_UNVERIFIED / EMAIL_REQUIRED / TENANT_INVALID" />
          <StatusBadge status={403} label="OAUTH_STATE_INVALID" />
          <StatusBadge status={409} label="OAUTH_ACCOUNT_LINK_CONFLICT" />
          <StatusBadge status={429} label="OAUTH_RATE_LIMIT_EXCEEDED" />
          <StatusBadge status={502} label="OAUTH_PROVIDER_ERROR" />
        </div>
        <KeyTable
          rows={[
            [
              "Browser flow (302)",
              "Sets session and CSRF cookies and redirects to the sanitized same-origin redirect_url (falls back to / via safeOAuthRedirect).",
            ],
            [
              "JSON cookie (200)",
              "Triggered by Accept: application/json. Returns Cache-Control: no-store with user_id, csrf_token, expires_at, and redirect_url.",
            ],
            [
              "Bearer (200)",
              "Triggered by the X-Auth-Type: bearer header. Returns Cache-Control: no-store with user_id, token, and expires_at.",
            ],
          ]}
        />
        <JsonDrawer
          title="JSON cookie callback response (Cache-Control: no-store)"
          status={200}
          statusLabel="Cookie"
          data={{
            user_id: "usr_01J...",
            csrf_token: "<64-hex>",
            expires_at: "2026-12-09T01:00:00Z",
            redirect_url: "/",
          }}
        />
        <JsonDrawer
          title="Bearer callback response (Cache-Control: no-store)"
          status={200}
          statusLabel="Bearer"
          data={{
            user_id: "usr_01J...",
            token: "<opaque-bearer-token>",
            expires_at: "2026-12-09T01:00:00Z",
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -b cookies.txt -c cookies.txt \\
  -H "Accept: application/json" \\
  "https://auth.example.com/auth/oauth/google/callback?code=$CODE&state=$STATE"`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch(\`/auth/oauth/google/callback\${window.location.search}\`, {
  credentials: "include",
  headers: { Accept: "application/json" },
});
const data = await res.json();`,
            },
          ]}
        />
        <Callout variant="security" title="Narrow CSRF exemption & redirect sanitization">
          <p>
            Only <code className="text-zinc-200">/auth/oauth/&#123;provider&#125;/callback</code>{" "}
            skips Double Submit CSRF so third-party <code className="text-zinc-200">form_post</code>{" "}
            callbacks succeed; signed state validation still blocks CSRF.
            Browser redirects pass through <code className="text-zinc-200">safeOAuthRedirect</code>{" "}
            to reject off-origin targets and fall back to <code className="text-zinc-200">/</code>,
            while JSON/bearer responses emit <code className="text-zinc-200">Cache-Control: no-store</code>.
          </p>
        </Callout>
      </Section>

      <Section title="POST /auth/totp/enroll" id="totp-enroll">
        <p>
          Begins TOTP enrollment for an authenticated, email-verified user.
          Protected by <code className="text-zinc-200">RequireAuth</code> and
          CSRF middleware. Responses include{" "}
          <code className="text-zinc-200">Cache-Control: no-store, private</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK (no-store, private)" />
          <StatusBadge status={403} label="EMAIL_NOT_VERIFIED" />
          <StatusBadge status={409} label="TOTP_ALREADY_ENABLED" />
        </div>
        <JsonDrawer
          title="Enrollment response"
          status={200}
          statusLabel="OK"
          data={{
            secret: "JBSWY3DPEHPK3PXP",
            otp_uri: "otpauth://totp/App:user@example.com?secret=JBSWY3DPEHPK3PXP&issuer=App&algorithm=SHA1&digits=6&period=30",
            qr_code: "data:image/png;base64,...",
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/totp/enroll \\
  -b cookies.txt \\
  -H "X-CSRF-Token: $CSRF_TOKEN"`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/totp/enroll", {
  method: "POST",
  credentials: "include",
  headers: { "X-CSRF-Token": csrfToken },
});
const { otp_uri, qr_code } = await res.json();`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/totp/confirm" id="totp-confirm">
        <p>
          Verifies the first TOTP code from the authenticator app, activates 2FA,
          and returns single-use backup codes with{" "}
          <code className="text-zinc-200">Cache-Control: no-store, private</code>.
          Protected by <code className="text-zinc-200">RequireAuth</code> and
          CSRF middleware.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK (no-store, private)" />
          <StatusBadge status={400} label="TOTP_CODE_INVALID / TOTP_NOT_ENROLLED" />
          <StatusBadge status={429} label="TOTP_RATE_LIMIT_EXCEEDED" />
        </div>
        <JsonDrawer title="Request body" data={{ code: "123456" }} />
        <JsonDrawer
          title="Confirmation response"
          status={200}
          statusLabel="OK"
          data={{
            confirmed: true,
            backup_codes: [
              "ABCD1234",
              "EFGH5678",
              "IJKL9012",
              "MNOP3456",
              "QRST7890",
              "UVWX1357",
              "YZAB2468",
              "CDEF3579",
              "GHJK4680",
              "LMNP5791",
            ],
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/totp/confirm \\
  -b cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"code":"123456"}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/totp/confirm", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": csrfToken,
  },
  body: JSON.stringify({ code }),
});
const { confirmed, backup_codes } = await res.json();`,
            },
          ]}
        />
      </Section>

      <Section title="GET /auth/totp/status" id="totp-status">
        <p>
          Reports whether TOTP two-factor authentication is enabled for the
          authenticated user. Responses carry{" "}
          <code className="text-zinc-200">Cache-Control: no-store</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK" />
          <StatusBadge status={401} label="SESSION_INVALID" />
        </div>
        <JsonDrawer
          title="Status response"
          status={200}
          statusLabel="OK"
          data={{ enabled: true }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -b cookies.txt https://auth.example.com/auth/totp/status`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/totp/status", { credentials: "include" });
const { enabled }: { enabled: boolean } = await res.json();`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/totp/disable & DELETE /auth/totp" id="totp-disable">
        <p>
          Disables TOTP after verifying the user&apos;s current password and a
          valid TOTP code. Accepts either <code className="text-zinc-200">code</code>{" "}
          or <code className="text-zinc-200">totp_code</code> in the request
          body. <code className="text-zinc-200">DELETE /auth/totp</code> is an
          alias of <code className="text-zinc-200">POST /auth/totp/disable</code>.
          Protected by <code className="text-zinc-200">RequireAuth</code>{" "}
          and CSRF middleware.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK" />
          <StatusBadge status={400} label="TOTP_CODE_INVALID / TOTP_NOT_ENROLLED" />
          <StatusBadge status={401} label="INVALID_CREDENTIALS" />
        </div>
        <JsonDrawer
          title="Request body (code or totp_code)"
          data={{ password: "correct-horse-battery-staple", code: "123456" }}
        />
        <JsonDrawer
          title="Disable response"
          status={200}
          statusLabel="OK"
          data={{
            disabled: true,
            message: "Two-factor authentication disabled",
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/totp/disable \\
  -b cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"password":"correct-horse-battery-staple","code":"123456"}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/totp/disable", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": csrfToken,
  },
  body: JSON.stringify({ password, code }),
});`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/totp/verify" id="totp-verify">
        <p>
          Completes a 2FA login challenge by redeeming{" "}
          <code className="text-zinc-200">challenge_token</code> and a 6-digit
          TOTP code for a cookie or bearer session. Protected by{" "}
          <code className="text-zinc-200">PreAuthMiddleware</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="Cookie / Bearer" />
          <StatusBadge status={400} label="TOTP_CODE_INVALID / TOTP_CODE_REPLAYED" />
          <StatusBadge status={401} label="TWO_FACTOR_TOKEN_INVALID / EXPIRED" />
          <StatusBadge status={429} label="TWO_FACTOR_MAX_ATTEMPTS_EXCEEDED / TOTP_RATE_LIMIT_EXCEEDED" />
        </div>
        <JsonDrawer
          title="Request body"
          data={{ challenge_token: "<challenge-token>", code: "123456" }}
        />
        <JsonDrawer
          title="Cookie session response"
          status={200}
          statusLabel="Cookie"
          data={{
            user_id: "usr_01J...",
            csrf_token: "<64-hex>",
            message: "Two-factor authentication successful",
          }}
        />
        <JsonDrawer
          title="Bearer session response"
          status={200}
          statusLabel="Bearer"
          data={{
            user_id: "usr_01J...",
            token: "<opaque-bearer-token>",
            expires_at: "2026-12-09T01:00:00Z",
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/totp/verify \\
  -b cookies.txt -c cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"challenge_token":"'"$CHALLENGE_TOKEN"'","code":"123456"}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/totp/verify", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": csrfToken,
  },
  body: JSON.stringify({ challenge_token: challengeToken, code }),
});`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/totp/backup" id="totp-backup">
        <p>
          Consumes a single-use backup code with{" "}
          <code className="text-zinc-200">challenge_token</code> to complete 2FA
          login and issue the same cookie or bearer session response as{" "}
          <code className="text-zinc-200">/auth/totp/verify</code>. Also served
          at <code className="text-zinc-200">POST /auth/totp/backup-code</code>{" "}
          (both paths are canonical). Protected by{" "}
          <code className="text-zinc-200">PreAuthMiddleware</code>. Go sentinel:{" "}
          <code className="text-zinc-200">autherr.ErrBackupCodeInvalid</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="Cookie / Bearer" />
          <StatusBadge status={400} label="TOTP_BACKUP_CODE_INVALID" />
          <StatusBadge status={401} label="TWO_FACTOR_TOKEN_INVALID / EXPIRED" />
        </div>
        <JsonDrawer
          title="Request body"
          data={{ challenge_token: "<challenge-token>", backup_code: "A1B2C3D4" }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/totp/backup \\
  -b cookies.txt -c cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"challenge_token":"'"$CHALLENGE_TOKEN"'","backup_code":"A1B2C3D4"}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/totp/backup", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": csrfToken,
  },
  body: JSON.stringify({
    challenge_token: challengeToken,
    backup_code: backupCode,
  }),
});`,
            },
          ]}
        />
      </Section>

      <Section title="TOTP errors" id="totp-errors">
        <EndpointTable
          rows={[
            [
              "400",
              "TOTP_NOT_ENROLLED",
              "Confirm, verify, or disable attempted before TOTP enrollment.",
            ],
            [
              "400",
              "TOTP_CODE_INVALID",
              "Malformed, wrong, or out-of-window (±1 step) 6-digit code.",
            ],
            [
              "400",
              "TOTP_CODE_REPLAYED",
              "Code already consumed within the replay window.",
            ],
            [
              "400",
              "TOTP_BACKUP_CODE_INVALID",
              "Unknown or already-spent backup code.",
            ],
            [
              "401",
              "TWO_FACTOR_TOKEN_INVALID",
              "Unknown, empty, or tampered challenge_token.",
            ],
            [
              "401",
              "TWO_FACTOR_TOKEN_EXPIRED",
              "Challenge token older than ChallengeTokenTTL (default 10m).",
            ],
            [
              "403",
              "EMAIL_NOT_VERIFIED",
              "Enrollment attempted before email verification.",
            ],
            [
              "409",
              "TOTP_ALREADY_ENABLED",
              "Enrollment attempted when 2FA is already active.",
            ],
            [
              "429",
              "TWO_FACTOR_MAX_ATTEMPTS_EXCEEDED",
              "Challenge token exhausted its allowed verification attempts.",
            ],
            [
              "429",
              "TOTP_RATE_LIMIT_EXCEEDED",
              "Dual-key TOTP IP or user rate-limit budget exhausted.",
            ],
          ]}
        />
        <div className="space-y-2.5">
          <JsonDrawer
            title="400 TOTP_CODE_REPLAYED"
            status={400}
            statusLabel="Bad Request"
            data={{
              code: "TOTP_CODE_REPLAYED",
              message: "totp code has already been used",
            }}
          />
          <JsonDrawer
            title="401 TWO_FACTOR_TOKEN_EXPIRED"
            status={401}
            statusLabel="Unauthorized"
            data={{
              code: "TWO_FACTOR_TOKEN_EXPIRED",
              message: "two-factor challenge token has expired",
            }}
          />
          <JsonDrawer
            title="429 TOTP_RATE_LIMIT_EXCEEDED"
            status={429}
            statusLabel="Too Many Requests"
            data={{
              code: "TOTP_RATE_LIMIT_EXCEEDED",
              message: "too many totp verification attempts",
            }}
          />
        </div>
      </Section>

      <Section title="Lifecycle walkthrough" id="lifecycle-walkthrough">
        <Code
          syncKey="totp-curl-go"
          tabs={[
            {
              label: "Enroll (cURL)",
              lang: "sh",
              code: `# POST /auth/totp/enroll → 200 EnrollmentResponse
# Returns { secret, otp_uri, qr_code } with Cache-Control: no-store, private
curl -s -X POST localhost:8080/auth/totp/enroll -b jar.txt \\
  -H "X-CSRF-Token: $CSRF"`,
            },
            {
              label: "Confirm (cURL)",
              lang: "sh",
              code: `# POST /auth/totp/confirm activates 2FA and returns 10 single-use backup codes.
curl -s -X POST localhost:8080/auth/totp/confirm -b jar.txt \\
  -H 'Content-Type: application/json' -H "X-CSRF-Token: $CSRF" \\
  -d '{"code":"123456"}'`,
            },
            {
              label: "Verify (cURL)",
              lang: "sh",
              code: `# POST /auth/totp/verify exchanges challenge_token + 6-digit code for a session.
curl -s -X POST localhost:8080/auth/totp/verify -c jar.txt \\
  -H 'Content-Type: application/json' -H "X-CSRF-Token: $CSRF" \\
  -d '{"challenge_token":"<challenge>","code":"123456"}'`,
            },
            {
              label: "Backup (cURL)",
              lang: "sh",
              code: `# POST /auth/totp/backup (also served at /auth/totp/backup-code) burns one backup code atomically.
curl -s -X POST localhost:8080/auth/totp/backup -c jar.txt \\
  -H 'Content-Type: application/json' -H "X-CSRF-Token: $CSRF" \\
  -d '{"challenge_token":"<challenge>","backup_code":"ABCD1234"}'`,
            },
            {
              label: "Disable (cURL)",
              lang: "sh",
              code: `# POST /auth/totp/disable (or DELETE /auth/totp) requires password or TOTP code.
curl -s -X POST localhost:8080/auth/totp/disable -b jar.txt \\
  -H 'Content-Type: application/json' -H "X-CSRF-Token: $CSRF" \\
  -d '{"code":"123456"}'`,
            },
          ]}
        />
      </Section>
    </div>
  );
}
