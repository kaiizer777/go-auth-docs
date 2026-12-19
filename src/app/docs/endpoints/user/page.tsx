import Link from "next/link";
import {
  Code,
  EndpointTable,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
  StatusBadge,
} from "@/components";

export default function UserEndpointsPage() {
  return (
    <div>
      <PageHeader
        kicker="Endpoint reference"
        title="User endpoints"
        lede="Self-service profile and account lifecycle routes for the authenticated user: GET, PATCH, and DELETE /auth/user, with their session and CSRF rules, request bodies, response shapes, rate limits, and error mapping."
      />

      <Section title="Route summary">
        <EndpointTable
          rows={[
            [
              "GET",
              "/auth/user",
              "Current profile as db.UserView; Cache-Control: no-store (handler/user.go:101-114).",
            ],
            [
              "PATCH",
              "/auth/user",
              "Body {\"email\":\"...\"}; strict JSON; Cache-Control: no-store (handler/user.go:117-166).",
            ],
            [
              "DELETE",
              "/auth/user",
              "Deletes the account and clears the session and CSRF cookies; 200 {\"status\":\"deleted\"} (handler/user.go:169-203).",
            ],
          ]}
        />
      </Section>

      <Section title="CSRF & auth rules" id="csrf-auth-rules">
        <KeyTable
          rows={[
            [
              "RequireAuth + CSRF",
              "All three routes are wrapped by sessionWrap, which is RequireAuth then CSRF (handler/handler.go:646-659; 621-623).",
            ],
            [
              "Mount conditions",
              "The routes mount only when the session handler, session service, and user service exist (handler/handler.go:149-154).",
            ],
            [
              "Cache-Control",
              "Every response is no-store: GET (handler/user.go:101-114), PATCH (handler/user.go:118), DELETE (handler/user.go:170,200-202).",
            ],
          ]}
        />
        <p>
          <Link
            href="/docs/endpoints/core#csrf-wire-error-contracts"
            className="text-emerald-400 hover:underline"
          >
            See CSRF &amp; wire error contracts in the core endpoint reference →
          </Link>
        </p>
      </Section>

      <Section title="GET /auth/user" id="get-user">
        <p>
          Returns the authenticated user&apos;s profile as{" "}
          <code className="text-zinc-200">db.UserView</code>{" "}
          (handler/user.go:101-114). The projection is secret-free: it has no
          password, hash, or token field (db/models.go:35-42). The response is{" "}
          <code className="text-zinc-200">Cache-Control: no-store</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK" />
          <StatusBadge status={401} label="UNAUTHENTICATED" />
        </div>
        <JsonDrawer
          title="GET /auth/user"
          status={200}
          statusLabel="OK"
          data={{
            ID: "6f1c2a9e-0000-4000-8000-000000000001",
            Email: "you@example.com",
            CredentialVersion: 3,
            EmailVerified: true,
            CreatedAt: "2026-12-01T10:00:00Z",
            UpdatedAt: "2026-12-01T10:00:00Z",
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl https://auth.example.com/auth/user \\
  -b cookies.txt`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/user", {
  credentials: "include",
});
if (!res.ok) {
  // 401: clear local state and go to login.
  throw new Error(\`GET /auth/user failed: \${res.status}\`);
}
const view: UserView = await res.json();`,
            },
          ]}
        />
      </Section>

      <Section title="PATCH /auth/user" id="update-user">
        <p>
          Updates the authenticated user&apos;s profile (handler/user.go:117-166).
          The body is strict JSON of the shape{" "}
          <code className="text-zinc-200">{'{"email":"..."}'}</code>: the handler
          enforces a 1 MiB cap, <code>DisallowUnknownFields</code>, and
          trailing-data rejection (handler/user.go:144-159), and sets{" "}
          <code className="text-zinc-200">Cache-Control: no-store</code>{" "}
          (handler/user.go:118).
        </p>
        <KeyTable
          rows={[
            [
              "Handler body rules",
              "handler/user.go:144-159 · 1 MiB cap, DisallowUnknownFields, and trailing-data rejection; Cache-Control: no-store at 118.",
            ],
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="Updated UserView" />
          <StatusBadge status={400} label="VALIDATION_ERROR" />
          <StatusBadge status={401} label="UNAUTHENTICATED" />
          <StatusBadge status={409} label="EMAIL_ALREADY_EXISTS" />
          <StatusBadge status={429} label="RATE_LIMIT_EXCEEDED" />
        </div>
        <JsonDrawer
          title="Request body"
          data={{ email: "new-address@example.com" }}
        />
        <JsonDrawer
          title="PATCH /auth/user"
          status={200}
          statusLabel="OK"
          data={{
            ID: "6f1c2a9e-0000-4000-8000-000000000001",
            Email: "new-address@example.com",
            CredentialVersion: 4,
            EmailVerified: false,
            CreatedAt: "2026-12-01T10:00:00Z",
            UpdatedAt: "2026-12-18T09:30:00Z",
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X PATCH https://auth.example.com/auth/user \\
  -b cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"email":"new-address@example.com"}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/user", {
  method: "PATCH",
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
        <p>
          Changing the email address deletes every session and bumps{" "}
          <code className="text-zinc-200">credential_version</code> inside the
          same transaction (user/service.go:78-131). The PATCH itself still
          returns 200, but the client&apos;s next authenticated request gets 401:
          refresh <code className="text-zinc-200">GET /auth/session</code> or send
          the user back to login.
        </p>
      </Section>

      <Section title="DELETE /auth/user" id="delete-user">
        <p>
          Deletes the authenticated account and all of its authentication state
          in one transaction (handler/user.go:169-203). The handler then clears
          the browser cookies and returns{" "}
          <code className="text-zinc-200">{'200 {"status":"deleted"}'}</code>.
        </p>
        <KeyTable
          rows={[
            [
              "Handler response",
              "handler/user.go:170,200-202 · Cache-Control: no-store, clears the session cookie and CSRF cookie, then returns 200 {\"status\":\"deleted\"}.",
            ],
          ]}
        />
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="Deleted" />
          <StatusBadge status={401} label="UNAUTHENTICATED" />
          <StatusBadge status={429} label="RATE_LIMIT_EXCEEDED" />
        </div>
        <JsonDrawer
          title="DELETE /auth/user"
          status={200}
          statusLabel="OK"
          data={{ status: "deleted" }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X DELETE https://auth.example.com/auth/user \\
  -b cookies.txt \\
  -H "X-CSRF-Token: $CSRF_TOKEN"`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/user", {
  method: "DELETE",
  credentials: "include",
  headers: { "X-CSRF-Token": csrfToken },
});
if (res.ok) {
  // Cookies are cleared server-side.
  window.location.assign("/login");
}`,
            },
          ]}
        />
        <p>
          The cookie cleanup is what makes deletion complete in the browser:
          without it the client would keep sending credentials for a user that
          no longer exists (CHANGELOG.md:56).
        </p>
      </Section>

      <Section title="Rate limits">
        <KeyTable
          rows={[
            ["Two tiers each", "Profile update and account deletion each have a per-user and a per-IP limiter, checked before any store work (handler/user.go:106-123,158-175)."],
            ["IP key", "ratelimit.IPKey(ip)."],
            ["Profile user key", "ratelimit.ProfileUserKey(uid.String()) (handler/user.go:114)."],
            ["Delete user key", "ratelimit.DeleteUserKey(uid.String()) (handler/user.go:166)."],
            ["Excess", "429 with Retry-After, written by ratelimit.WriteRateLimitError."],
            ["Sources", "CHANGELOG.md:32,44 · the same limiter pattern for session endpoints is at 50."],
          ]}
        />
        <p>
          Limiters are optional: a nil limiter leaves the endpoint unthrottled
          (handler/user.go:65-72). Wire them through:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="text-zinc-200">goauth.WithRateLimiters(ratelimit.RateLimiters&#123;Profile, ProfileIP, Delete, DeleteIP&#125;)</code>
          </li>
          <li>
            <code className="text-zinc-200">handler.WithRateLimiters(ratelimit.RateLimiters&#123;Profile, ProfileIP, Delete, DeleteIP&#125;)</code>{" "}
            (handler/handler.go:196)
          </li>
          <li>
            A standalone <code className="text-zinc-200">NewUserHandler</code> accepts the{" "}
            <code className="text-zinc-200">WithUserRateLimiters(ratelimit.RateLimiters) UserOption</code>{" "}
            helper (handler/user.go:42).
          </li>
        </ul>
      </Section>

      <Section title="Errors">
        <KeyTable
          rows={[
            ["401 UNAUTHENTICATED", "No session (handler/user.go:103-107,119-123,171-175)."],
            ["400 VALIDATION_ERROR", "Bad body, bad email, or trailing data (handler/user.go:144-159; user/service.go:51,65,167)."],
            ["409 EMAIL_ALREADY_EXISTS", "New address already claimed (user/service.go:89)."],
            ["429 RATE_LIMIT_EXCEEDED", "Limiter exceeded (handler/user.go:124-143,176-195)."],
            ["404 USER_NOT_FOUND", "Store lookup misses, propagated through the store."],
            ["500 internal", "Canonical envelope with details withheld (handler/user.go:205-209)."],
          ]}
        />
        <p>
          The canonical <code>{`{"code","message"}`}</code> envelope applies to
          every error response (CHANGELOG.md:16).
        </p>
      </Section>

      <p>
        Related guide:{" "}
        <Link
          href="/docs/user-management"
          className="text-emerald-400 hover:underline"
        >
          User management overview &amp; wiring
        </Link>
      </p>
    </div>
  );
}
