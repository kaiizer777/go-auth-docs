import Link from "next/link";
import { Callout, Code, EndpointTable, KeyTable, PageHeader, Section } from "@/components";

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
            ["Cookie (sid)", "HttpOnly: true, Secure: true, SameSite: Lax. Read only from the cookie."],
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
          tabs={[
            {
              label: "Cookie",
              code: `// POST /auth/login → 200 sets sid=HttpOnly;Secure;SameSite=Lax.
// No token in the body: the browser carries it from here on.
curl -c jar.txt -X POST localhost:8080/auth/login \\
  -H 'Content-Type: application/json' \\
  -d '{"email":"you@example.com","password":"..."}'`,
              lang: "sh",
            },
            {
              label: "Bearer",
              code: `// POST /auth/login with X-Auth-Type: bearer → 200 returns
// {"token": "<32-hex-char ID>"}. Send it back per request:
// Authorization: Bearer <token>. Never log or persist it.
curl -X POST localhost:8080/auth/login \\
  -H 'Content-Type: application/json' -H 'X-Auth-Type: bearer' \\
  -d '{"email":"you@example.com","password":"..."}'`,
              lang: "sh",
            },
          ]}
        />
      </Section>
      <Section title="Endpoints">
        <EndpointTable
          rows={[
            ["GET", "/auth/session", "Current session; session_id is the 64-char hash, never the raw token."],
            ["DELETE", "/auth/session", "Invalidate one session (idempotent) and clear the cookie."],
            ["GET", "/auth/sessions", "List active sessions with an is_current flag."],
            ["DELETE", "/auth/sessions", "Bulk revocation of all user sessions."],
            ["POST", "/auth/session/rotate", "Issue a fresh ID, invalidate the old one."],
            ["POST", "/auth/logout", "Server-side invalidation plus cookie clearance."],
          ]}
        />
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
          ]}
        />
      </Section>
      <Section title="Protecting a handler">
        <Code
          code={`// RequireAuth enforces transport binding and injects the session.
mux.Handle("/api/profile", handler.RequireAuth(sessionSvc, cfg)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
    sess := handler.SessionFromContext(r.Context()) // *session.Session, never the raw ID
    _ = sess
})))

// Rotate after privilege escalation: pass the raw 32-hex transport token
// (never sess.IDHash, the stored 64-hex digest). The raw ID is never logged.
rawID, err := session.ReadSessionCookie(r, cfg) // or session.ReadBearerToken(r) for bearer transport
if err != nil {
    errors.WriteHTTP(w, err) // SESSION_NOT_FOUND / SESSION_INVALID → 401
    return
}
newSess, newRawID, err := svc.RotateSession(ctx, rawID, ip, userAgent)
if err != nil {
    errors.WriteHTTP(w, err) // SESSION_NOT_FOUND / EXPIRED / INVALID → 401
    return
}
_ = newSess
_ = newRawID`}
        />
      </Section>
      <Section title="Errors">
        <KeyTable
          rows={[
            ["SESSION_NOT_FOUND → 401", "Unknown digest hash."],
            ["SESSION_EXPIRED → 401", "Idle or absolute timeout elapsed."],
            ["SESSION_INVALID → 401", "Invalidated by logout, rotation, or bulk revocation."],
          ]}
        />
      </Section>
    </div>
  );
}
