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
        lede="OAuth 2.0 / OIDC provider flows and TOTP two-factor authentication lifecycle routes. Every canonical /auth path is mirrored under /api/auth."
      />

      <Section title="Route summary">
        <EndpointTable
          rows={[
            ["GET", "/auth/oauth/{provider} (+ /api/auth/oauth/{provider})", "Initiate OAuth flow; sets signed state cookie and redirects (302). Returns 404 NOT_FOUND when OAuth is unmounted."],
            ["GET/POST", "/auth/oauth/{provider}/callback (+ /api/auth/...)", "Provider callback (CSRF-exempt); redirect, JSON cookie, or bearer. Returns 404 NOT_FOUND when OAuth is unmounted."],
            ["POST", "/auth/totp/enroll (+ /api/auth/totp/enroll)", "Authed + CSRF; generate secret, otpauth URI, and QR code. Returns 404 NOT_FOUND when TOTP is unconfigured."],
            ["POST", "/auth/totp/confirm (+ /api/auth/totp/confirm)", "Authed + CSRF; verify initial TOTP code and issue backup codes. Returns 404 NOT_FOUND when TOTP is unconfigured."],
            ["GET", "/auth/totp/status (+ /api/auth/totp/status)", "Authed; return whether TOTP 2FA is enabled. Returns 404 NOT_FOUND when TOTP is unconfigured."],
            ["POST / DELETE", "/auth/totp/disable, /auth/totp (+ /api/auth/...)", "Authed + CSRF; verify password + TOTP code and disable 2FA. Returns 404 NOT_FOUND when TOTP is unconfigured."],
            ["POST", "/auth/totp/verify (+ /api/auth/totp/verify)", "Pre-auth + CSRF; redeem login challenge token + TOTP code. Returns 404 NOT_FOUND when TOTP is unconfigured."],
            ["POST", "/auth/totp/backup, /auth/totp/backup-code (+ /api/auth/...)", "Pre-auth + CSRF; redeem login challenge token + backup code. Returns 404 NOT_FOUND when TOTP is unconfigured."],
          ]}
        />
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
          <code className="text-zinc-200">discord</code>. Alias:{" "}
          <code className="text-zinc-200">GET /api/auth/oauth/&#123;provider&#125;</code>.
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
          or <code className="text-zinc-200">?type=bearer</code>). Alias:{" "}
          <code className="text-zinc-200">GET/POST /api/auth/oauth/&#123;provider&#125;/callback</code>.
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
              "Triggered by X-Auth-Type: bearer or ?type=bearer. Returns Cache-Control: no-store with user_id, token, and expires_at.",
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
            (and its <code className="text-zinc-200">/api/auth</code> alias)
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
          Alias: <code className="text-zinc-200">POST /api/auth/totp/enroll</code>.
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
          CSRF middleware. Alias:{" "}
          <code className="text-zinc-200">POST /api/auth/totp/confirm</code>.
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
            backup_codes: ["A1B2C3D4", "E5F6G7H8"],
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
          authenticated user. Alias:{" "}
          <code className="text-zinc-200">GET /api/auth/totp/status</code>.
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
          body. Protected by <code className="text-zinc-200">RequireAuth</code>{" "}
          and CSRF middleware. Aliases:{" "}
          <code className="text-zinc-200">POST /api/auth/totp/disable</code> and{" "}
          <code className="text-zinc-200">DELETE /api/auth/totp</code>.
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
          <code className="text-zinc-200">PreAuthMiddleware</code>. Alias:{" "}
          <code className="text-zinc-200">POST /api/auth/totp/verify</code>.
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
          <code className="text-zinc-200">/auth/totp/verify</code>. Protected by{" "}
          <code className="text-zinc-200">PreAuthMiddleware</code>. Aliases:{" "}
          <code className="text-zinc-200">POST /auth/totp/backup-code</code>,{" "}
          <code className="text-zinc-200">POST /api/auth/totp/backup</code>, and{" "}
          <code className="text-zinc-200">POST /api/auth/totp/backup-code</code>{" "}
          (Go sentinel: <code className="text-zinc-200">autherr.ErrBackupCodeInvalid</code>).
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
    </div>
  );
}
