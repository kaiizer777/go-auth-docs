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
  title: "Auth flows — go-auth",
  description:
    "End-to-end signup, email verification, cookie and bearer login, TOTP 2FA challenges, magic link and passkey login, OAuth callbacks, password reset, and session revocation with Go and React TypeScript examples.",
};

export default function AuthFlows() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="Auth flows"
        lede="End-to-end signup, verification, login, session, logout, TOTP challenge, magic link, passkey, and OAuth callback flows."
      />
      <Section title="Signup to session">
        <KeyTable
          rows={[
            ["POST /auth/signup", "Create account; verification email dispatched asynchronously."],
            ["POST /auth/verify", "Consume the single-use verification token."],
            ["POST /auth/login", "Authenticate; returns a session or a 2FA challenge."],
            ["GET /auth/session", "Current session; session_id is the stored digest, never the raw token."],
            ["POST /auth/logout", "Server-side invalidation plus cookie clearance."],
          ]}
        />
        <p>
          Raw session tokens are never exposed via request-context accessors in
          v0.7.0;{" "}
          <code className="font-mono text-[13px] text-zinc-200">handler.SessionIDFromContext</code>{" "}
          returns{" "}
          <code className="font-mono text-[13px] text-zinc-200">(uuid.UUID, bool)</code>.
        </p>
        <div className="space-y-2">
          <JsonDrawer
            title="POST /auth/login (Cookie session)"
            status={200}
            statusLabel="OK"
            data={{
              user_id: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
              csrf_token:
                "4f2c9a8e1d7b6035a2c8e4f19073b6d5a4e2c1f8907b6d5c4a3e2f1d0c9b8a7e",
              message: "Login successful",
            }}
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
          <JsonDrawer
            title="Error envelope (autherr.Response)"
            status={401}
            statusLabel="Unauthorized"
            data={{
              code: "INVALID_CREDENTIALS",
              message: "invalid email or password",
            }}
          />
        </div>
      </Section>

      <Section title="Login with a TOTP challenge">
        <p>
          The service layer only verifies credentials (
          <code className="font-mono text-[13px] text-zinc-200">
            auth.Service.Login
          </code>{" "}
          takes a{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            auth.LoginRequest
          </code>{" "}
          and returns the user); the TOTP challenge is emitted by the HTTP
          handler when the account has TOTP enrolled.
        </p>
        <Code
          syncKey="auth-flows-totp"
          tabs={[
            {
              label: "1 · Challenge",
              lang: "sh",
              code: `# 1. Acquire a pre-auth CSRF cookie + token
curl -s -c cookies.txt localhost:8080/auth/csrf
# → {"csrf_token": "<csrf_token>"}

# 2. POST /auth/login with valid credentials (TOTP enrolled) → 200:
# {"two_factor_required": true, "challenge_token": "<...>", "expires_in": 600}
curl -s -b cookies.txt -c cookies.txt -X POST localhost:8080/auth/login \\
  -H 'Content-Type: application/json' \\
  -H 'X-CSRF-Token: <csrf_token>' \\
  -d '{"email":"you@example.com","password":"..."}'`,
            },
            {
              label: "2 · Verify",
              lang: "sh",
              code: `# Complete inside TOTP.ChallengeTokenTTL (10m), bounded by
# TOTP.MaxAttemptsPerWindow; excess attempts return 429.
curl -s -X POST localhost:8080/auth/totp/verify \\
  -H 'Content-Type: application/json' \\
  -d '{"challenge_token":"<challenge>","code":"123456"}'
# → session cookie or bearer token, as usual`,
            },
            {
              label: "Go",
              lang: "go",
              code: `// Password check first — the handler emits the challenge
// only when the account has TOTP enrolled.
user, err := svc.Login(ctx, auth.LoginRequest{Email: email, Password: password})
if err != nil {
    autherr.WriteJSON(w, err)
    return
}

// Complete inside TOTP.ChallengeTokenTTL (10m); attempts draw from
// TOTP.MaxAttemptsPerWindow (excess attempts return 429).
tok, err := totpSvc.ValidateChallengeToken(ctx, challenge)
if err != nil {
    autherr.WriteJSON(w, err) // expired or invalid challenge token → 401
    return
}
if err := totpSvc.VerifyCode(ctx, tok.UserID, code, clientIP); err != nil {
    autherr.WriteJSON(w, err) // replayed or invalid TOTP code → 400
    return
}
user, err = totpSvc.ConsumeChallengeToken(ctx, challenge)
if err != nil {
    autherr.WriteJSON(w, err)
    return
}
// → issue the session cookie or bearer token via sessionSvc.CreateSession.`,
            },
          ]}
        />
        <Callout variant="warning" title="Challenge tokens expire">
          <p>
            Complete verification inside TOTP.ChallengeTokenTTL (10 minutes by
            default). Attempts are rate-limited per TOTP.MaxAttemptsPerWindow;
            excess attempts return 429.
          </p>
        </Callout>
      </Section>

      <Section title="OAuth callback to session">
        <p>
          OAuth login ends in a regular session: the provider callback links or
          creates the account, then issues the same cookie or bearer session a
          password login would. The callback route is exempt from CSRF like
          other pre-auth entry points; session transport binding applies from
          there on.
        </p>
      </Section>

      <Section title="Magic link login">
        <p>
          Magic link login replaces the password with a single-use emailed
          token. Initiation is anti-enumerating: the response is the same
          whether or not the account exists.
        </p>
        <EndpointTable
          rows={[
            [
              "POST",
              "/auth/magic-link",
              'Pre-auth CSRF; body {"email"}; 200 generic message on success; 429 on rate limit; MAGIC_LINK_NOT_ENABLED when disabled.',
            ],
            [
              "GET",
              "/auth/magic-link/verify",
              "Token-free landing shell served by Handler.ServeMagicLinkLanding.",
            ],
            [
              "POST",
              "/auth/magic-link/verify",
              'Body {"token"}; pre-auth CSRF; cookie session or TOTP handoff.',
            ],
          ]}
        />
        <div className="space-y-2">
          <JsonDrawer
            title="POST /auth/magic-link/verify (TOTP handoff)"
            status={200}
            statusLabel="OK"
            data={{
              two_factor_required: true,
              challenge_token:
                "8f3c2a9b4e1d7f06c5a2b8e4d1f9073a6c5b4e2d1f8a9c7b6e5d4c3b2a1f0e9d",
              expires_in: 600,
            }}
          />
        </div>
        <p>
          Both POST routes are strict JSON through the shared{" "}
          <code className="font-mono text-[13px] text-zinc-200">decodeJSON</code>{" "}
          helper. Verify responses send{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            Cache-Control: no-store, private
          </code>{" "}
          and issue cookie sessions only (
          <code className="font-mono text-[13px] text-zinc-200">
            db.SessionTypeCookie
          </code>
          ).
        </p>
        <p>
          Full guide:{" "}
          <Link href="/docs/magic-links" className="text-emerald-300 hover:underline">
            magic links
          </Link>
          .
        </p>
      </Section>

      <Section title="Passkey login and registration">
        <p>
          Passkeys are WebAuthn credentials. Registration and credential
          management require a session; login is a pre-auth, discoverable
          ceremony.
        </p>
        <p>Authenticated (session; CSRF on state-changing requests):</p>
        <EndpointTable
          rows={[
            [
              "POST",
              "/auth/passkeys/register/begin",
              "Returns creation options for a new credential.",
            ],
            [
              "POST",
              "/auth/passkeys/register/finish?name=",
              "Stores the credential under the optional name.",
            ],
            ["GET", "/auth/passkeys", "Lists the user's credentials."],
            ["DELETE", "/auth/passkeys/{id}", "Deletes one credential."],
          ]}
        />
        <p>Pre-auth (pre-auth CSRF), discoverable login:</p>
        <EndpointTable
          rows={[
            [
              "POST",
              "/auth/passkeys/login/begin",
              "Returns assertion options; any email in the body is ignored.",
            ],
            [
              "POST",
              "/auth/passkeys/login/finish",
              "Completes the ceremony and issues a session.",
            ],
          ]}
        />
        <p>
          Because login begin always starts a discoverable ceremony, it never
          reveals whether an account exists. Full guide:{" "}
          <Link href="/docs/passkeys" className="text-emerald-300 hover:underline">
            passkeys
          </Link>
          .
        </p>
      </Section>

      <Section title="Password reset end to end">
        <p>
          Request always returns 200 (no account oracle); the emailed token is
          single-use and consumed with a DELETE on its digest. A password change
          wipes outstanding reset tokens and every session via{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            credential_version
          </code>
          .
        </p>
        <Code
          lang="go"
          code={`// 1. POST /auth/password/reset-request {"email": ...} → always 200.
// 2. User clicks {BaseURL}/auth/password/reset#token={token}; the bundled
//    /auth/email-link.js completes the fragment exchange.
// 3. POST /auth/password/reset consumes it and sets the new password.
user, err := svc.ResetPassword(ctx, auth.PasswordResetConfirmRequest{
    Token:       token,
    NewPassword: newPassword,
})
if err != nil {
    autherr.WriteJSON(w, err) // invalid/expired token or password policy failure → 400
    return
}
_ = user`}
        />
      </Section>

      <Section title="Logout and revocation">
        <p>
          No refresh tokens exist — rotation is the renewal model. See{" "}
          <Link href="/docs/sessions" className="text-emerald-300 hover:underline">
            Sessions
          </Link>{" "}
          for which endpoint each goal needs.
        </p>
        <Code
          lang="go"
          code={`// POST /auth/logout or DELETE /auth/session: single session.
if err := sessionSvc.InvalidateSession(ctx, rawID); err != nil {
    autherr.WriteJSON(w, err)
}

// DELETE /auth/sessions: every session for the user.
if err := sessionSvc.InvalidateAllUserSessions(ctx, userID); err != nil {
    autherr.WriteJSON(w, err)
}

// POST /auth/session/rotate: fresh ID on privilege escalation
// (pass the raw 32-hex transport token, never sess.IDHash).
newSess, newRawID, err := sessionSvc.RotateSession(ctx, rawID, ip, userAgent)`}
        />
      </Section>

      <Section title="React full-stack integration">
        <p>
          Cookie-mode React client wiring with{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            credentials: &quot;include&quot;
          </code>
          ,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            X-CSRF-Token
          </code>{" "}
          on state-changing requests, typed{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            {"{ code, message }"}
          </code>{" "}
          error parsing, and 2FA challenge handoff.
        </p>
        <Code
          syncKey="auth-flows-react"
          tabs={[
            {
              label: "AuthProvider",
              lang: "tsx",
              filename: "AuthProvider.tsx",
              code: `import { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { ReactNode } from "react";

export interface ApiErrorPayload {
  code: string;
  message: string;
}

export interface SessionInfo {
  session_id: string;
  created_at: string;
  last_active_at: string;
  expires_at: string;
  session_type: "cookie" | "bearer";
}

interface AuthContextValue {
  session: SessionInfo | null;
  csrfToken: string | null;
  loading: boolean;
  setCsrfToken: (token: string | null) => void;
  ensureCsrfToken: () => Promise<string>;
  refreshSession: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export async function parseApiError(res: Response): Promise<ApiErrorPayload> {
  try {
    const body = (await res.json()) as Partial<ApiErrorPayload>;
    return {
      code: typeof body.code === "string" ? body.code : "UNKNOWN_ERROR",
      message: typeof body.message === "string" ? body.message : res.statusText,
    };
  } catch {
    return { code: "UNKNOWN_ERROR", message: res.statusText };
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<SessionInfo | null>(null);
  const [csrfToken, setCsrfToken] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const ensureCsrfToken = useCallback(async (): Promise<string> => {
    if (csrfToken) return csrfToken;
    const res = await fetch("/auth/csrf", { credentials: "include" });
    if (!res.ok) {
      const err = await parseApiError(res);
      throw new Error(\`\${err.code}: \${err.message}\`);
    }
    const data = (await res.json()) as { csrf_token: string };
    setCsrfToken(data.csrf_token);
    return data.csrf_token;
  }, [csrfToken]);

  const refreshSession = useCallback(async () => {
    const res = await fetch("/auth/session", { credentials: "include" });
    if (!res.ok) {
      setSession(null);
      setLoading(false);
      return;
    }
    const data = (await res.json()) as { session: SessionInfo };
    setSession(data.session);
    setLoading(false);
  }, []);

  const logout = useCallback(async () => {
    const headers: Record<string, string> = {};
    if (csrfToken) headers["X-CSRF-Token"] = csrfToken;

    const res = await fetch("/auth/logout", {
      method: "POST",
      credentials: "include",
      headers,
    });
    if (!res.ok) {
      const err = await parseApiError(res);
      throw new Error(\`\${err.code}: \${err.message}\`);
    }
    setSession(null);
    setCsrfToken(null);
  }, [csrfToken]);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  return (
    <AuthContext.Provider
      value={{
        session,
        csrfToken,
        loading,
        setCsrfToken,
        ensureCsrfToken,
        refreshSession,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}`,
            },
            {
              label: "LoginForm",
              lang: "tsx",
              filename: "LoginForm.tsx",
              code: `import { useState } from "react";
import { parseApiError, useAuth } from "./AuthProvider";

type LoginSuccessResponse =
  | { user_id: string; csrf_token: string; message: string }
  | { two_factor_required: true; challenge_token: string; expires_in: number };

export function LoginForm({
  onChallenge,
}: {
  onChallenge: (challengeToken: string, expiresIn: number) => void;
}) {
  const { ensureCsrfToken, setCsrfToken, refreshSession } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const csrfToken = await ensureCsrfToken();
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
        const err = await parseApiError(res);
        setError(\`\${err.code}: \${err.message}\`);
        return;
      }

      const data = (await res.json()) as LoginSuccessResponse;
      if ("two_factor_required" in data && data.two_factor_required) {
        onChallenge(data.challenge_token, data.expires_in);
        return;
      }

      setCsrfToken(data.csrf_token);
      await refreshSession();
    } finally {
      setSubmitting(false);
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
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? "Signing in..." : "Sign in"}
      </button>
    </form>
  );
}`,
            },
            {
              label: "SignupForm",
              lang: "tsx",
              filename: "SignupForm.tsx",
              code: `import { useState } from "react";
import { parseApiError } from "./AuthProvider";

interface SignupResponse {
  message: string;
}

export function SignupForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setSubmitting(true);

    try {
      const csrfRes = await fetch("/auth/csrf", { credentials: "include" });
      const { csrf_token } = (await csrfRes.json()) as { csrf_token: string };
      const res = await fetch("/auth/signup", {
        method: "POST",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrf_token,
        },
        body: JSON.stringify({ email, password }),
      });
      if (!res.ok) {
        const err = await parseApiError(res);
        setError(\`\${err.code}: \${err.message}\`);
        return;
      }
      const data = (await res.json()) as SignupResponse;
      setNotice(data.message);
    } finally {
      setSubmitting(false);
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
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        minLength={8}
        required
      />
      {error && <p role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <button type="submit" disabled={submitting}>
        {submitting ? "Creating account..." : "Create account"}
      </button>
    </form>
  );
}`,
            },
            {
              label: "LogoutButton",
              lang: "tsx",
              filename: "LogoutButton.tsx",
              code: `import { useState } from "react";
import { useAuth } from "./AuthProvider";

export function LogoutButton({ onLoggedOut }: { onLoggedOut?: () => void }) {
  const { logout } = useAuth();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleClick() {
    setError(null);
    setPending(true);
    try {
      await logout();
      onLoggedOut?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Logout failed");
    } finally {
      setPending(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={handleClick} disabled={pending}>
        {pending ? "Signing out..." : "Sign out"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}`,
            },
            {
              label: "PasswordReset",
              lang: "tsx",
              filename: "PasswordResetForms.tsx",
              code: `import { useState } from "react";
import { parseApiError } from "./AuthProvider";

export function PasswordResetRequestForm() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleRequest(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const csrfRes = await fetch("/auth/csrf", { credentials: "include" });
    const { csrf_token } = (await csrfRes.json()) as { csrf_token: string };
    const res = await fetch("/auth/password/reset-request", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrf_token,
      },
      body: JSON.stringify({ email }),
    });
    if (!res.ok) {
      const err = await parseApiError(res);
      setError(\`\${err.code}: \${err.message}\`);
      return;
    }
    // Anti-enumeration: 200 is returned whether or not the account exists.
    const data = (await res.json()) as { message: string };
    setStatus(data.message);
  }

  return (
    <form onSubmit={handleRequest}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      {error && <p role="alert">{error}</p>}
      {status && <p role="status">{status}</p>}
      <button type="submit">Send reset link</button>
    </form>
  );
}

export function PasswordResetConfirmForm({
  token,
  onReset,
}: {
  token: string;
  onReset: () => void;
}) {
  const [newPassword, setNewPassword] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function handleConfirm(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const csrfRes = await fetch("/auth/csrf", { credentials: "include" });
    const { csrf_token } = (await csrfRes.json()) as { csrf_token: string };
    const res = await fetch("/auth/password/reset", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrf_token,
      },
      body: JSON.stringify({ token, new_password: newPassword }),
    });
    if (!res.ok) {
      const err = await parseApiError(res);
      setError(\`\${err.code}: \${err.message}\`);
      return;
    }
    onReset();
  }

  return (
    <form onSubmit={handleConfirm}>
      <input
        type="password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        minLength={8}
        required
      />
      {error && <p role="alert">{error}</p>}
      <button type="submit">Update password</button>
    </form>
  );
}`,
            },
          ]}
        />
      </Section>
    </div>
  );
}
