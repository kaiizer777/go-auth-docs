import type { Metadata } from "next";
import Link from "next/link";
import {
  Callout,
  Code,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "Sessions — go-auth",
  description:
    "128-bit session IDs hashed with SHA-256 at rest, dual cookie/bearer transport binding, idle and absolute timeouts, rotation, revocation, and React TypeScript session management.",
};

export default function Sessions() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="Sessions"
        lede="128-bit session IDs hashed with SHA-256 at rest, dual cookie/bearer transports with binding enforcement, idle and absolute timeouts, rotation, and server-side revocation."
      />
      <Section title="Identity model">
        <KeyTable
          rows={[
            ["16 CSPRNG bytes → 32 hex chars", "Raw session ID; generated per login, never reused."],
            ["SHA-256 at rest (64 hex chars)", "Only the digest is stored; the raw ID is never logged or returned after creation."],
            ["Fixation defense", "Fresh session ID on every login; RotateSession on privilege escalation."],
            ["credential_version", "Password change or reset invalidates all of the user's sessions immediately."],
          ]}
        />
      </Section>
      <Section title="Transports and binding">
        <KeyTable
          rows={[
            ["Cookie (sid)", "HttpOnly: true, Secure: true, SameSite: Lax, Path from SessionCookiePath (/ default; /auth accepted; narrower values rejected at validation, and writers fall back to / for invalid values). Read only from the cookie."],
            ["Bearer", "Authorization: Bearer <32-hex-char ID>. Read only from the header."],
            ["Binding rule", "Cookie sessions authenticate via cookie only; bearer sessions via header only."],
          ]}
        />
        <Callout variant="security" title="No cross-transport reads">
          <p>
            A session created over one transport is never accepted on the
            other. This closes session-injection vectors where an attacker
            plants one transport&apos;s credential into the other channel.
          </p>
        </Callout>
      </Section>
      <Section title="Timeouts">
        <KeyTable
          rows={[
            ["SessionIdleTimeout (30m)", "Sliding window on LastActiveAt; touched in the background with a 1-minute throttle."],
            ["SessionAbsoluteMaxAge (24h)", "Hard lifetime cap enforced on every lookup regardless of activity."],
          ]}
        />
      </Section>
      <Section title="Minting a session">
        <p>
          Password login mints the session; the handler sets the cookie or
          returns the bearer token. Guard the profile route the same way on
          every transport — see{" "}
          <Link href="/docs/middleware" className="text-emerald-300 hover:underline">
            middleware
          </Link>
          .
        </p>
        <Code
          syncKey="sessions-mint"
          tabs={[
            {
              label: "Cookie",
              code: `# POST /auth/login → 200 sets sid=HttpOnly;Secure;SameSite=Lax.
# No token in the body: the browser carries it from here on.
curl -c jar.txt -X POST localhost:8080/auth/login \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"you@example.com","password":"..."}'`,
              lang: "sh",
            },
            {
              label: "Bearer",
              code: `# POST /auth/login with X-Auth-Type: bearer → 200 returns
# {"token": "<32-hex-char ID>"}. Send it back per request:
# Authorization: Bearer <token>. Never log or persist it.
curl -X POST localhost:8080/auth/login \\
  -H 'Content-Type: application/json' -H 'X-Auth-Type: bearer' \\
  -d '{"email":"you@example.com","password":"..."}'`,
              lang: "sh",
            },
          ]}
        />
      </Section>
      <Section title="Endpoints">
        <p>
          The full route reference moved to the{" "}
          <Link
            href="/docs/endpoints/core"
            className="text-emerald-400 hover:underline"
          >
            core endpoint reference
          </Link>
          :{" "}
          <Link
            href="/docs/endpoints/core#get-session"
            className="text-emerald-400 hover:underline"
          >
            GET /auth/session
          </Link>
          ,{" "}
          <Link
            href="/docs/endpoints/core#logout"
            className="text-emerald-400 hover:underline"
          >
            logout and session delete
          </Link>
          ,{" "}
          <Link
            href="/docs/endpoints/core#list-sessions"
            className="text-emerald-400 hover:underline"
          >
            list sessions
          </Link>
          ,{" "}
          <Link
            href="/docs/endpoints/core#revoke-all-sessions"
            className="text-emerald-400 hover:underline"
          >
            revoke all sessions
          </Link>
          , and{" "}
          <Link
            href="/docs/endpoints/core#rotate-session"
            className="text-emerald-400 hover:underline"
          >
            rotate session
          </Link>
          .
        </p>
        <Callout variant="warning" title="Legacy /sessions shortcuts were removed">
          <p>
            The <code className="font-mono text-[13px] text-zinc-200">/sessions/*</code>{" "}
            shortcuts (current-session read/delete, list, rotate) were removed
            in 0.6.0 and now return{" "}
            <code className="font-mono text-[13px] text-zinc-200">404 NOT_FOUND</code>.
            Use{" "}
            <code className="font-mono text-[13px] text-zinc-200">/auth/session</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">/auth/sessions</code>, and{" "}
            <code className="font-mono text-[13px] text-zinc-200">/auth/session/rotate</code>.
          </p>
          <p>
            Session responses carry{" "}
            <code className="font-mono text-[13px] text-zinc-200">Cache-Control: no-store</code>,
            and the session endpoints are rate limited per user and per IP,
            returning{" "}
            <code className="font-mono text-[13px] text-zinc-200">429</code> with a{" "}
            <code className="font-mono text-[13px] text-zinc-200">Retry-After</code>{" "}
            header when exhausted.
          </p>
        </Callout>
      </Section>
      <Section title="Logout, revoke, rotate — which to use">
        <p>
          There are no refresh tokens. Rotation is the only renewal model:
          sessions die by idle timeout, absolute cap, or explicit
          invalidation — never by exchanging a long-lived token.
        </p>
        <KeyTable
          rows={[
            ["Log out this device → POST /auth/logout", "Invalidates the current session server-side and clears the cookie. DELETE /auth/session is the idempotent equivalent."],
            ["Kill every session → DELETE /auth/sessions", "Bulk revocation for password change, reset, or compromise (svc.InvalidateAllUserSessions)."],
            ["Fresh ID, same session → POST /auth/session/rotate", "Issues a new raw ID and invalidates the old one; call on privilege escalation (svc.RotateSession)."],
            ["Delete account → DELETE /auth/user", "Clears the session and CSRF cookies like logout."],
          ]}
        />
        <p>Fallback wiring fails closed:</p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>Auth.SessionHandler()</code> returns{" "}
            <code>handler.NewSessionHandler(nil, nil)</code> when unconfigured.
          </li>
          <li>
            <code>SessionHandler.Logout</code> /{" "}
            <code>SessionHandler.InvalidateAllSessions</code> return{" "}
            <code>500 INVALID_CONFIG</code> (
            <code>autherr.CodeInvalidConfig</code>) when{" "}
            <code>h.sessionSvc == nil</code>.
          </li>
          <li>
            <code>InvalidateAllSessions</code> checks{" "}
            <code>userID == uuid.Nil</code> first and returns{" "}
            <code>401 SESSION_INVALID</code> (wire-normalized from{" "}
            <code>ErrSessionNotFound</code>) on the missing-user path;{" "}
            <code>Logout</code> checks <code>h.sessionSvc == nil</code> first.
          </li>
          <li>
            A configured handler still clears the session and CSRF cookies and
            returns <code>200</code> when no session is present.
          </li>
        </ul>
        <p>
          <code>Auth.SessionService()</code> returns a fail-closed{" "}
          <code>unconfiguredSessionService</code> stub:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            Its methods return <code>errSessionNotConfigured</code> (
            <code>CodeInvalidConfig</code>) when the session service is nil (for
            example, <code>ListSessions</code> returns that error).
          </li>
          <li>
            The stub is not reached through the HTTP{" "}
            <code>GetCurrentSession</code> path when no session context is
            present, because the missing-context guard returns{" "}
            <code>ErrSessionNotFound</code> first.
          </li>
          <li>
            Direct <code>SessionHandler.Logout</code> /{" "}
            <code>InvalidateAllSessions</code> calls on an unconfigured handler
            hit the nil-service guards described above.
          </li>
        </ul>
      </Section>
      <Section title="Protecting a handler">
        <Code
          lang="go"
          code={`// Construct the session service (returns (session.Service, error)) and wire the handler:
// store implements db.CoreStore; a nil store returns autherr.CodeInvalidConfig.
sessionSvc, err := session.NewServiceWithStore(store, cfg)
if err != nil {
    log.Fatal(err)
}
sessionHandler := handler.NewSessionHandler(sessionSvc, cfg)

// RequireAuth enforces transport binding and injects the session.
mux.Handle("/api/profile", handler.RequireAuth(sessionSvc, cfg)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
    sess := handler.SessionFromContext(r.Context()) // *session.Session, never the raw ID
    _ = sess
})))

// Rotate after privilege escalation: pass the raw 32-hex transport token
// (never sess.IDHash, the stored 64-hex digest). The raw ID is never logged.
rawID, err := session.ReadSessionCookie(r, cfg) // or session.ReadBearerToken(r) for bearer transport
if err != nil {
    autherr.WriteJSON(w, err) // missing or invalid session → 401
    return
}
newSess, newRawID, err := sessionSvc.RotateSession(ctx, rawID, ip, userAgent)
if err != nil {
    autherr.WriteJSON(w, err) // expired or invalid session → 401
    return
}
_ = sessionHandler
_ = newSess
_ = newRawID`}
        />
      </Section>

      <Section title="React active-sessions UI">
        <p>
          Manage active sessions in cookie mode: list sessions with{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            is_current
          </code>{" "}
          detection, rotate the current session on privilege escalation, revoke
          the current device, or invalidate all sessions with{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            X-CSRF-Token
          </code>{" "}
          and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            401 SESSION_INVALID
          </code>{" "}
          handling.
        </p>
        <Code
          lang="tsx"
          filename="ActiveSessionsPanel.tsx"
          code={`import { useCallback, useEffect, useState } from "react";

interface SessionWire {
  session_id: string;
  created_at: string;
  last_active_at: string;
  expires_at: string;
  session_type: "cookie" | "bearer";
}

interface SessionListItem extends SessionWire {
  is_current: boolean;
}

interface ApiErrorPayload {
  code: string;
  message: string;
}

async function parseError(res: Response): Promise<ApiErrorPayload> {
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

export function ActiveSessionsPanel({
  csrfToken,
  onSessionInvalid,
}: {
  csrfToken: string;
  onSessionInvalid: () => void;
}) {
  const [sessions, setSessions] = useState<SessionListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setError(null);
    const res = await fetch("/auth/sessions", { credentials: "include" });
    if (res.status === 401) {
      onSessionInvalid();
      return;
    }
    if (!res.ok) {
      const err = await parseError(res);
      setError(\`\${err.code}: \${err.message}\`);
      setLoading(false);
      return;
    }
    const data = (await res.json()) as { sessions: SessionListItem[] };
    setSessions(data.sessions);
    setLoading(false);
  }, [onSessionInvalid]);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  async function rotateCurrentSession() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/auth/session/rotate", {
        method: "POST",
        credentials: "include",
        headers: { "X-CSRF-Token": csrfToken },
      });
      if (res.status === 401) {
        onSessionInvalid();
        return;
      }
      if (!res.ok) {
        const err = await parseError(res);
        setError(\`\${err.code}: \${err.message}\`);
        return;
      }
      await loadSessions();
    } finally {
      setBusy(false);
    }
  }

  async function revokeCurrentSession() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/auth/session", {
        method: "DELETE",
        credentials: "include",
        headers: { "X-CSRF-Token": csrfToken },
      });
      if (!res.ok && res.status !== 401) {
        const err = await parseError(res);
        setError(\`\${err.code}: \${err.message}\`);
        return;
      }
      onSessionInvalid();
    } finally {
      setBusy(false);
    }
  }

  async function revokeAllSessions() {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/auth/sessions", {
        method: "DELETE",
        credentials: "include",
        headers: { "X-CSRF-Token": csrfToken },
      });
      if (!res.ok && res.status !== 401) {
        const err = await parseError(res);
        setError(\`\${err.code}: \${err.message}\`);
        return;
      }
      setSessions([]);
      onSessionInvalid();
    } finally {
      setBusy(false);
    }
  }

  if (loading) return <p>Loading active sessions...</p>;

  return (
    <div>
      <div>
        <button type="button" onClick={rotateCurrentSession} disabled={busy}>
          Rotate current session
        </button>
        <button type="button" onClick={revokeCurrentSession} disabled={busy}>
          Log out this device
        </button>
        <button type="button" onClick={revokeAllSessions} disabled={busy}>
          Revoke all sessions
        </button>
      </div>

      {error && <p role="alert">{error}</p>}

      {sessions.length === 0 ? (
        <p>No active sessions.</p>
      ) : (
        <ul>
          {sessions.map((s) => (
            <li key={s.session_id}>
              <code>{s.session_id.slice(0, 12)}…</code>
              <span>{s.session_type}</span>
              {s.is_current && <span>Current</span>}
              <time dateTime={s.last_active_at}>
                Active {new Date(s.last_active_at).toLocaleString()}
              </time>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}`}
        />
      </Section>

      <Section title="Errors">
        <KeyTable
          rows={[
            ["SESSION_INVALID → 401", "Unknown digest, expired idle/absolute timeout, or invalidated by logout, rotation, or bulk revocation."],
            ["RATE_LIMIT_EXCEEDED → 429", "Per-user or per-IP session budget exhausted; honor the Retry-After header."],
          ]}
        />
      </Section>
    </div>
  );
}
