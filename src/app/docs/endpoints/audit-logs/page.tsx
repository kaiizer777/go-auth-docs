import Link from "next/link";
import {
  Code,
  EndpointTable,
  KeyTable,
  PageHeader,
  Section,
  StatusBadge,
} from "@/components";

export default function AuditLogEndpointsPage() {
  return (
    <div>
      <PageHeader
        kicker="Endpoint reference"
        title="Audit log endpoints"
        lede="The read-only audit query route: GET /auth/audit-logs, with its session and CSRF rules, query bounds, response shape, rate limits, and the privacy contract for stored entries."
      />

      <Section title="Route summary">
        <EndpointTable
          rows={[
            [
              "GET",
              "/auth/audit-logs",
              "List the authenticated user's audit entries. Requires a session plus CSRF; response is never cached.",
            ],
          ]}
        />
      </Section>

      <Section title="CSRF & auth rules" id="csrf-auth-rules">
        <KeyTable
          rows={[
            [
              "Session + CSRF",
              "The route sits behind RequireAuth plus CSRF (handler/handler.go:666-670; sessionWrap is auth then CSRF at 621-623).",
            ],
            [
              "Cache-Control",
              "no-store is set twice on purpose: by the route wrapper (handler/handler.go:668) and by the handler itself (handler/audit.go:65).",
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

      <Section title="GET /auth/audit-logs" id="list-audit-logs">
        <p>
          Lists the authenticated user&apos;s own audit entries. The route
          requires a session plus CSRF, the handler always scopes the query to
          the authenticated user, and every response is{" "}
          <code className="text-zinc-200">Cache-Control: no-store</code>{" "}
          (handler/audit.go:64-128; handler/handler.go:666-670).
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="JSON array" />
          <StatusBadge status={400} label="VALIDATION_ERROR" />
          <StatusBadge status={401} label="UNAUTHENTICATED" />
          <StatusBadge status={403} label="CSRF_TOKEN_INVALID" />
          <StatusBadge status={429} label="RATE_LIMIT_EXCEEDED" />
        </div>
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl "https://auth.example.com/auth/audit-logs?limit=50&offset=0" \\
  -b cookies.txt \\
  -H "X-CSRF-Token: $CSRF_TOKEN"`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/audit-logs?limit=50&offset=0", {
  credentials: "include",
  headers: { "X-CSRF-Token": csrfToken },
});
if (!res.ok) {
  throw new Error(\`GET /auth/audit-logs failed: \${res.status}\`);
}
const entries: AuditLog[] = await res.json();`,
            },
          ]}
        />
      </Section>

      <Section title="Query parameters">
        <KeyTable
          rows={[
            ["limit", "Default audit.DefaultLimit (50); accepted 1-100; anything else is 400 VALIDATION_ERROR (handler/audit.go:93-102)."],
            ["offset", "Default 0; accepted 0-10,000; anything else is 400 VALIDATION_ERROR (handler/audit.go:104-113)."],
            ["event_type", "Optional exact-match filter, passed straight into db.AuditLogFilter.EventType (handler/audit.go:117)."],
          ]}
        />
        <p>
          The service re-clamps defensively before hitting the store: limit ≤ 0
          becomes 50 and &gt; 100 becomes 100; offset &lt; 0 becomes 0 and &gt;
          10,000 becomes 10,000 (audit/service.go:132-141). The handler rejects
          out-of-range values first, so this is a second line of defense for
          direct service calls.
        </p>
      </Section>

      <Section title="Response">
        <p>
          A successful call returns <code>200</code> with a JSON array of audit
          entries marshalled from <code>db.AuditLog</code>: <code>ID</code>,{" "}
          <code>UserID</code>, <code>EventType</code>, <code>IPAddress</code>,{" "}
          <code>UserAgent</code>, <code>Metadata</code>, and{" "}
          <code>CreatedAt</code> (db/models.go:331-339).
        </p>
        <KeyTable
          rows={[
            ["Empty result", "An empty array instead of null when there are no rows (handler/audit.go:125-128; CHANGELOG.md:62)."],
            ["User scope", "The handler always passes the authenticated UserID (handler/audit.go:115-120); List rejects a nil user ID (audit/service.go:129-131)."],
            ["No caching", "Cache-Control: no-store on every response (handler/handler.go:668; handler/audit.go:65)."],
          ]}
        />
      </Section>

      <Section title="Rate limits">
        <KeyTable
          rows={[
            ["Two tiers", "The list route is limited per user and per IP, checked before parsing the query (handler/audit.go:72-91)."],
            ["IP key", "ratelimit.IPKey(ip) (handler/audit.go:73)."],
            ["User key", "\"audit:user:\" + uid.String() (handler/audit.go:82)."],
            ["Excess", "429 with Retry-After, written by ratelimit.WriteRateLimitError."],
            ["Source", "CHANGELOG.md:70."],
          ]}
        />
        <p>
          Limiters are optional: a nil limiter leaves the route unthrottled
          (handler/audit.go:51-54). Wire them through:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>goauth.WithRateLimiters(ratelimit.RateLimiters&#123;Audit, AuditIP&#125;)</code>
          </li>
          <li>
            <code>handler.WithRateLimiters(ratelimit.RateLimiters&#123;Audit, AuditIP&#125;)</code>{" "}
            (handler/handler.go:196)
          </li>
          <li>
            A standalone <code>NewAuditHandler</code> accepts the{" "}
            <code>WithAuditHandlerRateLimiters(ratelimit.RateLimiters) AuditOption</code>{" "}
            helper (handler/audit.go:37).
          </li>
        </ul>
      </Section>

      <p>
        Related guide:{" "}
        <Link
          href="/docs/audit-logs"
          className="text-emerald-400 hover:underline"
        >
          Audit logs overview &amp; wiring
        </Link>
      </p>
    </div>
  );
}
