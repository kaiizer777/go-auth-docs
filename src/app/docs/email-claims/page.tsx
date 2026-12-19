import type { Metadata } from "next";
import Link from "next/link";
import {
  Callout,
  Code,
  EndpointTable,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "Email Dispatch & Claims — go-auth",
  description:
    "Asynchronous verification and password-reset email dispatching, claimed_emails uniqueness, anti-enumeration parity, and backfill helpers.",
};

export default function EmailClaims() {
  return (
    <div>
      <PageHeader
        kicker="Security & Delivery"
        title="Email & Claims"
        lede="Bounded asynchronous email dispatch for verification and password resets, paired with atomic claimed_emails ownership and anti-enumeration parity."
      />

      <Section title="Email Hooks & Payloads">
        <p>
          Email delivery is unified on <code>email.Dispatcher</code>. Configure
          the send callbacks on <code>cfg.EmailHooks</code> and build the root
          with <code>goauth.NewWithStore(store, cfg, ...)</code>; the dispatcher
          is exposed by <code>authSvc.EmailDispatcher()</code>.{" "}
          <code>email.NewAsyncDispatcher</code> with{" "}
          <code>email.DispatcherConfig</code> remains the standalone dispatcher
          form for services constructed directly (for example{" "}
          <code>magiclink.Dependencies.EmailDispatcher</code>).
        </p>
        <p>
          The core <code>auth</code> subpackage still takes the narrower{" "}
          <code>auth.EmailDispatcher</code> (verification and reset only) with
          the <code>(cfg, store, dispatcher)</code> argument order, where{" "}
          <code>store</code> is a <code>db.CoreStore</code> (a nil store returns{" "}
          <code>autherr.CodeInvalidConfig</code>).
        </p>
        <KeyTable
          rows={[
            [
              "email.Dispatcher",
              "Interface with DispatchVerification(ctx, payload) error, DispatchPasswordReset(ctx, payload) error, DispatchMagicLink(ctx, payload) error, and Shutdown(ctx) error; configured through cfg.EmailHooks and exposed by authSvc.EmailDispatcher().",
            ],
            [
              "VerificationEmailPayload",
              "Structured payload: { UserID, To, Token, URL string; ExpiresAt time.Time }.",
            ],
            [
              "PasswordResetEmailPayload",
              "Structured payload: { UserID, To, Token, URL string; ExpiresAt time.Time }.",
            ],
            [
              "MagicLinkEmailPayload",
              "Structured payload: { UserID, To, Token, URL string; ExpiresAt time.Time }.",
            ],
            [
              "BuildVerificationURL",
              'Builds baseURL + "/auth/verify/email#token=" + escaped token for /auth/email-link.js.',
            ],
            [
              "BuildResetURL",
              'Builds baseURL + "/auth/password/reset#token=" + escaped token for /auth/email-link.js.',
            ],
          ]}
        />
        <Code
          lang="go"
          filename="email_setup.go"
          code={`const baseURL = "https://app.example.com"

// Simple callbacks for the root: the payload is built for you.
cfg.EmailHooks = email.Hooks{
    SendVerificationEmail: func(ctx context.Context, recipient, token string) error {
        return mailer.Send(ctx, recipient, "Verify your email",
            email.BuildVerificationURL(baseURL, token))
    },
    SendPasswordResetEmail: func(ctx context.Context, recipient, token string) error {
        return mailer.Send(ctx, recipient, "Reset your password",
            email.BuildResetURL(baseURL, token))
    },
    SendMagicLinkEmail: func(ctx context.Context, recipient, token string) error {
        return mailer.Send(ctx, recipient, "Sign in to your account",
            email.BuildMagicLinkURL(baseURL, token))
    },
}

authSvc, err := goauth.NewWithStore(store, cfg)
if err != nil {
    log.Fatal(err)
}
defer authSvc.Close() // drains the email dispatcher on shutdown

// Standalone dispatcher form for services constructed directly
// (for example magiclink.Dependencies.EmailDispatcher):
dispCfg := email.DispatcherConfig{
    BaseURL:              baseURL,
    EmailDispatchTimeout: 10 * time.Second,
    SendVerificationEmail: func(ctx context.Context, p email.VerificationEmailPayload) error {
        // p.To, p.URL, p.Token, p.ExpiresAt
        return mailer.Send(ctx, p.To, "Verify your email", p.URL)
    },
    SendPasswordResetEmail: func(ctx context.Context, p email.PasswordResetEmailPayload) error {
        return mailer.Send(ctx, p.To, "Reset your password", p.URL)
    },
    SendMagicLinkEmail: func(ctx context.Context, p email.MagicLinkEmailPayload) error {
        // p.URL is {BaseURL}/auth/magic-link/verify#token=...
        return mailer.Send(ctx, p.To, "Sign in to your account", p.URL)
    },
}

dispatcher := email.NewAsyncDispatcher(dispCfg, logger)
defer dispatcher.Shutdown(ctx)`}
        />
      </Section>

      <Section title="Async Dispatcher & Graceful Shutdown">
        <p>
          <code>email.NewAsyncDispatcher(opts, logger)</code> dispatches
          verification and password-reset emails off the request path using
          <code>DispatchVerification(ctx, payload) error</code> and{" "}
          <code>DispatchPasswordReset(ctx, payload) error</code>. Set{" "}
          <code>DisableAsyncEmailDispatch: true</code> in{" "}
          <code>DispatcherConfig</code> when synchronous execution is required
          in tests.
        </p>
        <KeyTable
          rows={[
            [
              "Semaphore bound",
              "Concurrent in-flight dispatches are bounded by emailDispatchSemaphoreSize = 128.",
            ],
            [
              "Pending queue",
              "Waiting dispatches are bounded by a non-blocking queue of emailDispatchPendingSize = 256.",
            ],
            [
              "Overflow drop",
              "When the pending queue is full, the dispatcher returns the EMAIL_DISPATCH_FAILED error (autherr.CodeEmailDispatchFailed) to the caller; the HTTP layer still answers generic success.",
            ],
            [
              "Pending waiter timeout",
              "Queued waiters wait up to EmailDispatchTimeout (default 10s), then return the EMAIL_DISPATCH_TIMEOUT error (autherr.CodeEmailDispatchTimeout) to the caller instead of being silently dropped.",
            ],
            [
              "Control-char rejection",
              "ASCII control characters in To are rejected with autherr.CodeInvalidEmail before invoking hooks.",
            ],
            [
              "Nil hook handling",
              "If SendVerificationEmail or SendPasswordResetEmail is nil, the dispatcher returns the EMAIL_HOOK_NIL error to the caller (logged) instead of dropping silently.",
            ],
            [
              "Shutdown(ctx)",
              "Drains in-flight async email goroutines until completion or ctx cancellation.",
            ],
          ]}
        />
        <Code
          lang="go"
          filename="shutdown.go"
          code={`shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
defer cancel()

if err := dispatcher.Shutdown(shutdownCtx); err != nil {
    logger.Error("email dispatcher shutdown incomplete", "err", err)
}`}
        />
        <Callout variant="warning" title="Drain the dispatcher on process exit">
          <p>
            Always call <code>dispatcher.Shutdown(ctx)</code> during server
            teardown so in-flight verification and reset emails are not dropped
            mid-send. Leaving hooks nil logs an error instead
            of delivering mail.
          </p>
        </Callout>
      </Section>

      <Section title="Claimed Emails & Normalization">
        <p>
          To prevent race conditions and duplicate account ownership across
          primary and OAuth/linked identities, <code>go-auth</code> tracks
          ownership in the <code>claimed_emails</code> table via{" "}
          <code>db.ClaimedEmailStore</code>.
        </p>
        <p>
          User identifiers use <code>github.com/google/uuid</code>{" "}
          <code>uuid.UUID</code> (v1.6.0, intentionally retained as the v1
          identifier type); <code>uuid.Nil</code> is the unset sentinel.
        </p>
        <KeyTable
          rows={[
            [
              "db.ClaimedEmail",
              "Model fields: Email (ClaimKeyValue), OwnerUserID (uuid.UUID), Verified (bool), CreatedAt, UpdatedAt. MySQL uses varchar(255) COLLATE utf8mb4_bin for byte-for-byte comparison.",
            ],
            [
              "db.NormalizeEmail(email)",
              "Canonicalizes addresses with strings.ToLower(strings.TrimSpace(email)).",
            ],
            [
              "db.ValidateEmail / ValidateClaimableEmail",
              "Validates email syntax and claimability constraints before persistence.",
            ],
            [
              "db.ClaimedEmailStore",
              "Methods: Claim(ctx, email, ownerID, verified), Get(ctx, email), Release(ctx, email, ownerID), ReleaseByUserID(ctx, ownerID).",
            ],
            [
              "autherr.ErrEmailClaimed",
              'Maps to autherr.CodeEmailAlreadyExists ("email address is claimed by another account").',
            ],
          ]}
        />
      </Section>

      <Section title="Anti-Enumeration Parity & Unverified Recovery">
        <p>
          Inside <code>Signup</code>, the service claims{" "}
          <code>(user.Email, user.ID, false)</code> within{" "}
          <code>s.store.Transaction</code>. Both <code>POST /auth/signup</code>{" "}
          and <code>POST /auth/password/reset-request</code> maintain
          anti-enumeration parity:
        </p>
        <EndpointTable
          rows={[
            [
              "POST",
              "/auth/signup",
              "On autherr.ErrEmailClaimed, runs a dummy crypto.HashPassword for timing parity and returns the generic 200 new-registration response without mutating the account (100 ms minimum floor).",
            ],
            [
              "POST",
              "/auth/password/reset-request",
              "Returns 200 regardless of whether the normalized email exists or is claimed; the unknown-email branch performs equal transaction work to blunt enumeration timing.",
            ],
          ]}
        />
        <Callout variant="security" title="Unverified account recovery">
          <p>
            When an unverified existing user signs up again,{" "}
            <code>Signup</code> rotates their password, increments{" "}
            <code>credential_version</code>, and purges unverified links,
            sessions, and tokens before dispatching a fresh verification email.
          </p>
        </Callout>
        <div className="space-y-2">
          <JsonDrawer
            title="POST /auth/signup — 200 anti-enumeration response"
            status={200}
            statusLabel="OK"
            data={{
              message:
                "If this email is eligible, a verification link has been sent.",
            }}
          />
          <JsonDrawer
            title="POST /auth/password/reset-request — 200 anti-enumeration response"
            status={200}
            statusLabel="OK"
            data={{
              message:
                "If an account exists for that email, a reset link has been sent.",
            }}
          />
        </div>
      </Section>

      <Section title="Backfilling Existing Deployments">
        <p>
          When upgrading an existing database to populate{" "}
          <code>claimed_emails</code>, run the idempotent backfill helper for
          your storage backend:
        </p>
        <Code
          tabs={[
            {
              label: "SQL (GORM)",
              lang: "go",
              filename: "backfill_sql.go",
              code: `// Scans users in 500-row keyset pages and populates claimed_emails.
if _, err := gormstore.BackfillClaimedEmails(ctx, gormDB); err != nil {
    return fmt.Errorf("backfill claimed emails: %w", err)
}`,
            },
            {
              label: "MongoDB",
              lang: "go",
              filename: "backfill_mongo.go",
              code: `if err := mongostore.BackfillClaimedEmails(ctx, database); err != nil {
    return fmt.Errorf("backfill claimed emails: %w", err)
}`,
            },
          ]}
        />
      </Section>

      <Section title="React Client: Verification & Password Reset Requests">
        <p>
          State-changing requests must send <code>credentials: &quot;include&quot;</code>,
          attach the <code>X-CSRF-Token</code> header, and parse structured{" "}
          <code>{`{ code, message }`}</code> errors.
        </p>
        <Code
          lang="tsx"
          filename="auth-email-actions.tsx"
          code={`"use client";

import { useState } from "react";

interface ApiError {
  code: string;
  message: string;
}

function isApiError(value: unknown): value is ApiError {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.code === "string" && typeof record.message === "string";
}

async function postAuthAction(
  endpoint: "/auth/signup" | "/auth/password/reset-request",
  csrfToken: string,
  body: Record<string, string>,
): Promise<void> {
  const res = await fetch(endpoint, {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": csrfToken,
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const payload: unknown = await res.json().catch(() => null);
    if (isApiError(payload)) {
      throw new Error(\`\${payload.code}: \${payload.message}\`);
    }
    throw new Error(\`Request failed with status \${res.status}\`);
  }
}

export function PasswordResetRequestForm({ csrfToken }: { csrfToken: string }) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setStatus(null);
    try {
      await postAuthAction("/auth/password/reset-request", csrfToken, { email });
      setStatus("Check your inbox if an account matches that address.");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Request failed");
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <button type="submit">Send reset link</button>
      {status && <p role="status">{status}</p>}
      {error && <p role="alert">{error}</p>}
    </form>
  );
}`}
        />
        <p>
          See{" "}
          <Link href="/docs/errors" className="text-emerald-300 hover:underline">
            error handling
          </Link>{" "}
          for the full <code>autherr.Response</code> contract.
        </p>
        <p>
          Delivery hooks and dispatcher behavior:{" "}
          <Link href="/docs/email" className="text-emerald-300 hover:underline">
            email hooks
          </Link>
          .
        </p>
      </Section>
    </div>
  );
}
