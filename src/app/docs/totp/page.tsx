import type { Metadata } from "next";
import Link from "next/link";
import {
  Callout,
  Code,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "TOTP / 2FA — go-auth",
  description:
    "RFC 6238 TOTP two-factor authentication with AES-256-GCM secrets, Argon2id backup codes, dual-key rate limits, challenge tokens, and replay-proof verification.",
};

export default function TOTP() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="TOTP / 2FA"
        lede="RFC 6238 time-based codes with AES-256-GCM encrypted secrets, Argon2id backup codes, dual-key rate limits, short-lived challenge tokens, and replay-proof verification."
      />

      <Section title="Parameters">
        <KeyTable
          rows={[
            [
              "RFC 6238 codes",
              "HMAC-SHA1, 30-second step, ±1 step tolerance, 6 decimal digits.",
            ],
            [
              "Secrets at rest",
              "Persisted as db.TOTPSecret (TableName() -> \"totp_secrets\"): AES-256-GCM EncryptedSecret with a fresh CSPRNG nonce per encryption and json:\"-\" tags; LogValue() redacts encrypted_secret and backup_codes as [REDACTED].",
            ],
            [
              "Backup codes",
              "10 single-use codes, 8 uppercase alphanumerics, Argon2id-hashed; consumed atomically.",
            ],
            [
              "Verified-email prerequisite",
              "Enrollment requires a verified email address (EMAIL_NOT_VERIFIED 403 otherwise).",
            ],
            [
              "Disable rule",
              "Fresh authentication: current password OR a valid 6-digit TOTP code.",
            ],
            [
              "Response caching",
              "Enroll, confirm, and 2FA challenge responses set Cache-Control: no-store, private and Pragma: no-cache.",
            ],
          ]}
        />
      </Section>

      <Section title="Login interception">
        <p>
          When a 2FA-enabled user passes the password check on{" "}
          <code>POST /auth/login</code>, the handler does not mint a session
          cookie or bearer token. Instead, it returns HTTP <code>200</code>{" "}
          with <code>two_factor_required: true</code>, a short-lived 32-byte
          challenge token (SHA-256 stored, 10-minute default TTL), and{" "}
          <code>expires_in</code> in seconds. Validation and consumption are
          decoupled, and the token is hard-deleted on success or exhaustion.
        </p>
        <Code
          lang="ts"
          filename="login-challenge.ts"
          code={`interface ApiErrorPayload {
  code: string;
  message: string;
}

type LoginResponse =
  | { two_factor_required: true; challenge_token: string; expires_in: number }
  | { two_factor_required?: false; user_id: string; csrf_token?: string; message?: string; token?: string; expires_at?: string };

async function loginWithOptional2FA(
  email: string,
  password: string,
  csrfToken: string,
): Promise<LoginResponse> {
  const res = await fetch("/auth/login", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfToken,
    },
    body: JSON.stringify({ email, password }),
  });

  if (!res.ok) {
    const err = (await res.json()) as ApiErrorPayload;
    throw new Error(\`\${err.code}: \${err.message}\`);
  }

  return (await res.json()) as LoginResponse;
}`}
        />
        <JsonDrawer
          title="POST /auth/login (2FA Challenge)"
          status={200}
          statusLabel="OK"
          data={{
            two_factor_required: true,
            challenge_token:
              "8f3c2a9b4e1d7f06c5a2b8e4d1f9073a6c5b4e2d1f8a9c7b6e5d4c3b2a1f0e9d",
            expires_in: 600,
          }}
        />
      </Section>

      <Section title="Lifecycle walkthrough">
        <p>
          Enrollment, confirmation, status, and disablement require an
          authenticated session (see{" "}
          <Link
            href="/docs/middleware"
            className="text-emerald-300 hover:underline"
          >
            middleware
          </Link>
          ) plus <code>X-CSRF-Token</code> on cookie-authenticated mutations.
          Verification endpoints (<code>/auth/totp/verify</code> and{" "}
          <code>/auth/totp/backup</code>) are pre-session and exchange the{" "}
          <code>challenge_token</code> for a session.
        </p>

        <p>
          The full cURL lifecycle walkthrough lives in the{" "}
          <Link
            href="/docs/endpoints/oauth-totp#lifecycle-walkthrough"
            className="text-emerald-300 hover:underline"
          >
            TOTP endpoint reference
          </Link>
          .
        </p>

        <Code
          lang="go"
          filename="totp_service.go"
          code={`// Construct totp.Service directly (fails fast on nil store or invalid TOTPConfig).
// store implements db.TwoFactorStore (Users(), TOTP(), Transaction); a nil store
// returns autherr.CodeInvalidConfig. totp.RewrapSecrets keeps autherr.CodeDatabaseError
// for a nil store (totp/rewrap.go:44).
// Standalone configs using external stores should validate via cfg.ValidateForExternalStore().
// hashParams drives backup-code hashing and dummy-hash verification; invalid parameters return CodeInvalidConfig.
totpSvc, err := totp.NewServiceWithStore(
    store,
    cfg.TOTP,
    crypto.HashParams{
        Memory:      cfg.Argon2.Memory,
        Time:        cfg.Argon2.Time,
        Parallelism: cfg.Argon2.Parallelism,
        SaltLength:  cfg.Argon2.SaltLength,
        KeyLength:   cfg.Argon2.KeyLength,
    },
    limiter,
    logger,
)
if err != nil {
    return err
}

// totp.Service contract (totp/service.go) — user-scoped methods take uuid.UUID.
// Enroll checks email verification and returns *totp.EnrollmentResponse
// containing Secret, OTPURI, and base64 PNG QRCode.
res, err := totpSvc.Enroll(ctx, userID) // EMAIL_NOT_VERIFIED → 403, TOTP_ALREADY_ENABLED → 409
if err != nil {
    autherr.WriteJSON(w, err)
    return
}
_ = res // { secret, otp_uri, qr_code }

// ConfirmEnrollment verifies the first 6-digit code and returns 10 Argon2id-hashed backup codes.
backupCodes, err := totpSvc.ConfirmEnrollment(ctx, userID, code) // TOTP_CODE_INVALID → 400
if err != nil {
    autherr.WriteJSON(w, err)
    return
}
_ = backupCodes

// Login challenge flow: CreateChallengeToken → ValidateChallengeToken → VerifyCode / VerifyBackupCode
// (RecordTokenAttempt on failure) → ConsumeChallengeToken.
resolver, err := ratelimit.NewIPResolver(cfg.TrustedProxies)
if err != nil {
    return err
}
ip := resolver.Resolve(r)
if !totpLimiter.Allow(ratelimit.TOTPIPKey(ip)) {
    ratelimit.WriteRateLimitError(w, totpLimiter.RetryAfter(ratelimit.TOTPIPKey(ip)))
    return
}
tok, err := totpSvc.ValidateChallengeToken(ctx, rawToken) // TWO_FACTOR_TOKEN_INVALID/EXPIRED → 401
if err != nil {
    autherr.WriteJSON(w, err)
    return
}
if !totpLimiter.Allow(ratelimit.TOTPUserKey(tok.UserID.String())) {
    ratelimit.WriteRateLimitError(w, totpLimiter.RetryAfter(ratelimit.TOTPUserKey(tok.UserID.String())))
    return
}
if err := totpSvc.VerifyCode(ctx, tok.UserID, code, ip); err != nil {
    if _, attemptErr := totpSvc.RecordTokenAttempt(ctx, rawToken); attemptErr != nil {
        autherr.WriteJSON(w, attemptErr) // TWO_FACTOR_MAX_ATTEMPTS_EXCEEDED → 429
        return
    }
    autherr.WriteJSON(w, err) // TOTP_CODE_INVALID / TOTP_CODE_REPLAYED → 400
    return
}
user, err := totpSvc.ConsumeChallengeToken(ctx, rawToken)
if err != nil {
    autherr.WriteJSON(w, err)
    return
}
_ = user

// DisableTOTP requires either password or code (totp_code).
if err := totpSvc.DisableTOTP(ctx, userID, password, code); err != nil {
    autherr.WriteJSON(w, err)
    return
}
enabled, err := totpSvc.Status(ctx, userID)`}
        />
        <p>
          Passing <code>nil</code> as the limiter above no longer disables
          throttling: <code>NewServiceWithStore</code> builds a limiter from{" "}
          <code>AttemptWindow</code> / <code>MaxAttemptsPerWindow</code>{" "}
          (defaults: 5 attempts per 5 minutes).{" "}
          <code>DisableTOTP</code> is throttled per user before any credential
          check.
        </p>
        <p>
          User-scoped signatures use <code>uuid.UUID</code> (
          <code>github.com/google/uuid</code> v1.6.0, intentionally retained as
          the v1 identifier type) with <code>uuid.Nil</code> as the unset
          sentinel.
        </p>
      </Section>

      <Section title="React 2FA integration">
        <p>
          Complete React TypeScript components for QR enrollment (rendering{" "}
          <code>qr_code</code> with <code>otp_uri</code> / <code>secret</code>{" "}
          manual fallback), 6-digit confirmation, login challenge verification,
          and backup code display or redemption.
        </p>
        <Code
          syncKey="totp-react"
          tabs={[
            {
              label: "Enroll & Confirm",
              lang: "tsx",
              filename: "TOTPSetup.tsx",
              code: `import { useState } from "react";

interface EnrollmentResponse {
  secret: string;
  otp_uri: string;
  qr_code: string;
}

interface ConfirmResponse {
  confirmed: boolean;
  backup_codes: string[];
}

interface ApiErrorPayload {
  code: string;
  message: string;
}

export function TOTPSetup({ csrfToken }: { csrfToken: string }) {
  const [setup, setSetup] = useState<EnrollmentResponse | null>(null);
  const [code, setCode] = useState("");
  const [backupCodes, setBackupCodes] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function startEnroll() {
    setError(null);
    const res = await fetch("/auth/totp/enroll", {
      method: "POST",
      credentials: "include",
      headers: { "X-CSRF-Token": csrfToken },
    });
    if (!res.ok) {
      const err = (await res.json()) as ApiErrorPayload;
      setError(\`\${err.code}: \${err.message}\`);
      return;
    }
    setSetup((await res.json()) as EnrollmentResponse);
  }

  async function confirmEnroll(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const res = await fetch("/auth/totp/confirm", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
      },
      body: JSON.stringify({ code: code.trim() }),
    });
    if (!res.ok) {
      const err = (await res.json()) as ApiErrorPayload;
      setError(\`\${err.code}: \${err.message}\`);
      return;
    }
    const data = (await res.json()) as ConfirmResponse;
    setBackupCodes(data.backup_codes);
  }

  if (backupCodes) {
    return (
      <div>
        <h3>Save your backup codes</h3>
        <ul>
          {backupCodes.map((c) => (
            <li key={c}>
              <code>{c}</code>
            </li>
          ))}
        </ul>
      </div>
    );
  }

  return (
    <div>
      {!setup ? (
        <button type="button" onClick={startEnroll}>
          Enable 2FA
        </button>
      ) : (
        <form onSubmit={confirmEnroll}>
          <img src={setup.qr_code} alt="Scan with your authenticator app" />
          <p>
            Manual secret: <code>{setup.secret}</code>
          </p>
          <a href={setup.otp_uri}>Open in authenticator app</a>
          <input
            type="text"
            inputMode="numeric"
            pattern="[0-9]{6}"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="6-digit code"
            required
          />
          <button type="submit">Confirm</button>
        </form>
      )}
      {error ? <p role="alert">{error}</p> : null}
    </div>
  );
}`,
            },
            {
              label: "Challenge & Backup",
              lang: "tsx",
              filename: "TOTPChallengeForm.tsx",
              code: `import { useState } from "react";

interface ApiErrorPayload {
  code: string;
  message: string;
}

export function TOTPChallengeForm({
  challengeToken,
  csrfToken,
  onAuthenticated,
}: {
  challengeToken: string;
  csrfToken: string;
  onAuthenticated: () => void;
}) {
  const [useBackup, setUseBackup] = useState(false);
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const endpoint = useBackup ? "/auth/totp/backup" : "/auth/totp/verify";
    const payload = useBackup
      ? { challenge_token: challengeToken, backup_code: value.trim() }
      : { challenge_token: challengeToken, code: value.trim() };

    const res = await fetch(endpoint, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
      },
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const err = (await res.json()) as ApiErrorPayload;
      setError(\`\${err.code}: \${err.message}\`);
      return;
    }

    onAuthenticated();
  }

  return (
    <form onSubmit={submit}>
      <input
        type="text"
        inputMode={useBackup ? "text" : "numeric"}
        maxLength={useBackup ? 16 : 6}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder={useBackup ? "Backup code (e.g. ABCD1234)" : "6-digit code"}
        required
      />
      <button type="submit">Verify</button>
      <button type="button" onClick={() => setUseBackup((b) => !b)}>
        {useBackup ? "Use authenticator code" : "Use a backup code"}
      </button>
      {error ? <p role="alert">{error}</p> : null}
    </form>
  );
}`,
            },
          ]}
        />
      </Section>

      <Section title="Rate limits and replay">
        <KeyTable
          rows={[
            [
              "Dual keys",
              "ratelimit.TOTPIPKey(ip) (totp:ip:<ip>) and ratelimit.TOTPUserKey(userID) (totp:user:<user_id>), isolated from login budgets.",
            ],
            [
              "Challenge attempts",
              "RecordTokenAttempt tracks attempts per challenge token; exceeding the limit returns TWO_FACTOR_MAX_ATTEMPTS_EXCEEDED (429).",
            ],
            [
              "Replay table",
              "totp_used_codes with UNIQUE(user_id, code_hash) plus a 90s application-driven cutoff on SQL (300s TTL index on MongoDB); concurrent reuse collapses to one success.",
            ],
          ]}
        />
        <Callout variant="warning" title="One code, one session">
          <p>
            Five concurrent verifications of the same code yield exactly one{" "}
            <code>200</code> and four <code>400 TOTP_CODE_REPLAYED</code>{" "}
            responses — enforced in the database, not in process memory.
          </p>
        </Callout>
      </Section>

      <Section title="Endpoints">
        <p>
          See the{" "}
          <Link
            href="/docs/endpoints/oauth-totp#route-summary"
            className="text-emerald-300 hover:underline"
          >
            route summary
          </Link>{" "}
          in the TOTP endpoint reference.
        </p>
      </Section>

      <Section title="Errors">
        <p>
          See{" "}
          <Link
            href="/docs/endpoints/oauth-totp#totp-errors"
            className="text-emerald-300 hover:underline"
          >
            TOTP errors
          </Link>{" "}
          in the TOTP endpoint reference.
        </p>
      </Section>
    </div>
  );
}
