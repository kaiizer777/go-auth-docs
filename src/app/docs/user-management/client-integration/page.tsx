import type { Metadata } from "next";
import Link from "next/link";
import { Callout, Code, KeyTable, PageHeader, Section } from "@/components";

export const metadata: Metadata = {
  title: "Client Integration — User management — go-auth",
  description:
    "Browser-side integration for /auth/user: the React profile form, session invalidation after an email change, account deletion, CSRF headers, and error branching.",
};

export default function ClientIntegrationPage() {
  return (
    <div>
      <PageHeader
        kicker="Guides · User management"
        title="Client Integration"
        lede="Browser-side wiring for /auth/user: CSRF bootstrap, the React profile form, session invalidation after an email change, account deletion, and error branching."
      />

      <Section title="CSRF and credentials">
        <KeyTable
          rows={[
            ["GET /auth/csrf", "Returns {\"csrf_token\":\"<64-hex>\"}, sets the csrf_token cookie, reuses a valid cookie, and sends Cache-Control: no-store (src/app/docs/endpoints/core/page.tsx:138-170)."],
            ["Mutations", "Send X-CSRF-Token with credentials: \"include\" so the session and CSRF cookies ride along."],
            ["Authed routes", "CSRF middleware plus RequireAuth. Authorization: Bearer alone skips CSRF, but X-Auth-Type: bearer paired with a session cookie fails 403 CSRF_TOKEN_INVALID (src/app/docs/endpoints/core/page.tsx:77-79)."],
          ]}
        />
        <Code
          lang="ts"
          filename="csrf.ts"
          code={`async function getCsrfToken(): Promise<string> {
  const res = await fetch("/auth/csrf", { credentials: "include" });
  if (!res.ok) throw new Error(\`CSRF bootstrap failed: \${res.status}\`);
  const { csrf_token }: { csrf_token: string } = await res.json();
  return csrf_token;
}`}
        />
      </Section>

      <Section title="Update profile form (React)">
        <p>
          <code>PATCH /auth/user</code> takes strict JSON of the shape{" "}
          <code>{`{"email":"user@example.com"}`}</code> with a 1 MiB cap,{" "}
          <code>DisallowUnknownFields</code>, trailing-data rejection, and{" "}
          <code>Cache-Control: no-store</code> (handler/user.go:144-159, 118).
        </p>
        <Code
          lang="tsx"
          filename="UpdateProfileForm.tsx"
          code={`import { useState, type FormEvent } from "react";

interface UserView {
  ID: string;
  Email: string;
  CredentialVersion: number;
  EmailVerified: boolean;
  CreatedAt: string;
  UpdatedAt: string;
}

interface ApiError {
  code: string;
  message: string;
}

export function UpdateProfileForm({
  csrfToken,
  initialEmail,
  onSessionInvalidated,
}: {
  csrfToken: string;
  initialEmail: string;
  onSessionInvalidated: () => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<ApiError | null>(null);
  const [saved, setSaved] = useState<UserView | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/auth/user", {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const body = (await res.json()) as Partial<ApiError>;
        setError({
          code: body.code ?? "UNKNOWN_ERROR",
          message: body.message ?? res.statusText,
        });
        return;
      }
      const view = (await res.json()) as UserView;
      setSaved(view);
      const normalized = (value: string) =>
        value.trim().toLowerCase();
      if (normalized(view.Email) !== normalized(initialEmail)) {
        // The server deleted every session and bumped
        // credential_version: refresh GET /auth/session or re-login.
        onSessionInvalidated();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <label htmlFor="email">Email</label>
      <input
        id="email"
        type="email"
        value={email}
        autoComplete="email"
        onChange={(event) => setEmail(event.target.value)}
      />
      {error && (
        <p role="alert">
          {error.code}: {error.message}
        </p>
      )}
      {saved && (
        <p>
          Saved. Email verified: {String(saved.EmailVerified)}
        </p>
      )}
      <button type="submit" disabled={busy}>
        {busy ? "Saving..." : "Save"}
      </button>
    </form>
  );
}`}
        />
      </Section>

      <Section title="Session invalidation after an email change">
        <Callout variant="warning" title="An email change logs the user out everywhere">
          <p>
            Every session is deleted and <code>credential_version</code> is
            bumped inside the transaction. The PATCH itself returns 200, but the
            client&apos;s next authenticated request gets 401. Refresh the
            session or send the user back to login.
          </p>
        </Callout>
        <p>
          Inside the same transaction an email change deletes verification and
          password-reset tokens, deletes every session, sets{" "}
          <code>EmailVerified=false</code>, and bumps{" "}
          <code>credential_version</code> (user/service.go:78-131). The new
          session state only becomes visible to the client on the next request.
        </p>
        <Code
          lang="tsx"
          filename="refresh-session.ts"
          code={`async function refreshSession<T>(): Promise<T | null> {
  const res = await fetch("/auth/session", { credentials: "include" });
  // Any non-OK response means the session is gone: clear local state and
  // send the user to login instead of retrying the mutation.
  if (!res.ok) return null;
  return (await res.json()) as T;
}`}
        />
      </Section>

      <Section title="Deleting the account from the client">
        <KeyTable
          rows={[
            ["DELETE /auth/user", "Requires the CSRF header and returns 200 {\"status\":\"deleted\"}; the server clears the session and CSRF cookies (handler/user.go:169-203)."],
            ["401 without a session", "UNAUTHENTICATED or SESSION_INVALID: clear local state and go to login."],
            ["429 RATE_LIMIT_EXCEEDED", "Includes Retry-After; wait it out instead of retrying in a loop (handler/user.go:176-195)."],
          ]}
        />
        <Code
          lang="ts"
          filename="delete-account.ts"
          code={`interface ApiError {
  code: string;
  message: string;
}

async function deleteAccount(csrfToken: string): Promise<void> {
  const res = await fetch("/auth/user", {
    method: "DELETE",
    credentials: "include",
    headers: { "X-CSRF-Token": csrfToken },
  });

  if (res.status === 429) {
    const retryAfter = res.headers.get("Retry-After") ?? "unknown";
    throw new Error(\`RATE_LIMIT_EXCEEDED: retry in \${retryAfter}s\`);
  }
  if (!res.ok) {
    const body = (await res.json()) as Partial<ApiError>;
    throw new Error(
      \`\${body.code ?? res.status}: \${body.message ?? res.statusText}\`,
    );
  }

  // 200 {"status":"deleted"}: cookies are cleared server-side.
  window.location.assign("/login");
}`}
        />
      </Section>

      <Section title="Errors in the client">
        <KeyTable
          rows={[
            ["401 UNAUTHENTICATED / SESSION_INVALID, 404 USER_NOT_FOUND", "Clear local state and go to login; a missing user is the same as signed-out."],
            ["403 CSRF_TOKEN_INVALID", "Re-fetch /auth/csrf once and retry the request at most once."],
            ["400 VALIDATION_ERROR", "Show the message as a field error next to the input."],
            ["409 EMAIL_ALREADY_EXISTS", "Show an inline conflict on the email field."],
            ["429 RATE_LIMIT_EXCEEDED", "Honor Retry-After; never retry in a loop."],
            ["500 INTERNAL_ERROR", "Show a generic message with no server details."],
          ]}
        />
        <p>
          The server-side mapping for each status is in the{" "}
          <Link
            href="/docs/error-reference#user-management"
            className="text-emerald-300 hover:underline"
          >
            Errors section
          </Link>{" "}
          of the User management overview.
        </p>
        <p>
          The CSRF token, the session cookie, and the user&apos;s email are never
          written to console logs or analytics.
        </p>
      </Section>

      <p className="pt-1 text-sm text-zinc-400">
        See also the{" "}
        <Link href="/docs/user-management" className="text-emerald-300 hover:underline">
          User management overview
        </Link>{" "}
        for the endpoint reference, rate limits, and audit entries.
      </p>
    </div>
  );
}
