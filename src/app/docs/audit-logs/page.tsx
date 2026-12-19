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
  title: "Audit logs: Overview & Wiring — go-auth",
  description:
    "Bounded, user-scoped audit queries in go-auth 0.7.0: GET /auth/audit-logs, limit and offset caps, empty-array responses, UTF-8-safe field truncation, and per-user and per-IP rate limits.",
};

export default function AuditLogsPage() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="Overview & Wiring"
        lede="Bounded, user-scoped audit queries in go-auth 0.7.0: list only your own security events through GET /auth/audit-logs, with hard limit and offset caps, UTF-8-safe field truncation, and per-user plus per-IP rate limits."
      />

      <Section title="Overview">
        <p>
          go-auth records security events in{" "}
          <code className="font-mono text-[13px] text-zinc-200">audit_logs</code> and
          serves them read-only to the authenticated user through{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            GET /auth/audit-logs
          </code>. The route requires a session plus CSRF, returns only the
          caller&apos;s rows, caps paging at limit 100 / offset 10,000, and sends{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            Cache-Control: no-store
          </code>{" "}
          on every response.
        </p>
        <p>
          The audit service owns both sides of the record:{" "}
          <code className="font-mono text-[13px] text-zinc-200">Record</code> persists
          an entry,{" "}
          <code className="font-mono text-[13px] text-zinc-200">RecordTx</code> writes
          inside a caller&apos;s transaction without logging, and{" "}
          <code className="font-mono text-[13px] text-zinc-200">LogRecorded</code>{" "}
          emits the success log after a commit. Stored entries are secret-free; the
          Privacy section covers what is kept and what is logged.
        </p>
      </Section>

      <Section title="Wiring">
        <p>
          The HTTP layer lives in{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            handler/audit.go
          </code>
          ; options are threaded from{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            handler/handler.go
          </code>{" "}
          and the root{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            goauth.go
          </code>
          .
        </p>
        <Code
          lang="go"
          code={`// handler/audit.go
type AuditHandler struct // :17
type AuditOption func(*AuditHandler) // :25
func WithAuditHandlerIPResolver(resolver *ratelimit.IPResolver) AuditOption // :28
func WithAuditHandlerRateLimiters(l ratelimit.RateLimiters) AuditOption // :37
func NewAuditHandler(svc audit.Service, opts ...AuditOption) *AuditHandler // :46
func (ah *AuditHandler) ListAuditLogs(w http.ResponseWriter, r *http.Request) // :60`}
        />
        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Handler and root options
        </h3>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>handler.WithAuditService(as audit.Service) Option</code>{" "}
            (<code>handler/handler.go:166</code>) attaches the service that
            enables the audit route.
          </li>
          <li>
            <code>
              handler.WithRateLimiters(ratelimit.RateLimiters&#123;Audit, AuditIP&#125;)
            </code>{" "}
            (<code>handler/handler.go:196</code>) sets <code>Audit</code>/
            <code>AuditIP</code> on <code>Handler</code>; <code>Handler</code>{" "}
            passes them to <code>NewAuditHandler</code> through{" "}
            <code>WithAuditHandlerRateLimiters</code> (
            <code>handler/handler.go:551-553</code>).
          </li>
          <li>
            <code>
              handler.WithAuditHandlerRateLimiters(ratelimit.RateLimiters) AuditOption
            </code>{" "}
            (<code>handler/audit.go:37</code>) is the standalone{" "}
            <code>AuditOption</code> for <code>NewAuditHandler</code>; it reads{" "}
            <code>Audit</code> and <code>AuditIP</code> (nil fields leave the
            matching tier unthrottled).
          </li>
          <li>
            Route: <code>GET /auth/audit-logs</code> (
            <code>handler/handler.go:556-560</code>) inside the session block;
            the wrapper sets <code>Cache-Control: no-store</code> at{" "}
            <code>558</code>.
          </li>
          <li>
            <code>(*goauth.Auth).AuditService() audit.Service</code> (
            <code>goauth.go:753</code>) is the fail-closed accessor for the
            unexported <code>auditSvc</code> field.
          </li>
          <li>
            <code>
              goauth.WithRateLimiters(ratelimit.RateLimiters&#123;Audit, AuditIP&#125;)
            </code>{" "}
            (<code>goauth.go:141</code>) is the root option setting the{" "}
            <code>Audit</code>/<code>AuditIP</code> limiter fields (nil fields
            keep the library defaults).
          </li>
          <li>
            Service construction (<code>goauth.go:334-338</code>): the store is
            asserted to <code>db.AuditStore</code> (a missing bundle fails boot
            with <code>autherr.CodeDatabaseError</code>), then{" "}
            <code>audit.NewService(auditStore)</code> is called.
          </li>
        </ul>
        <h3 className="pt-2 text-sm font-semibold text-zinc-200">
          Audit service and store
        </h3>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>audit.NewService(store db.AuditStore)</code> (
            <code>audit/service.go:49-54</code>) returns{" "}
            <code>(Service, error)</code>; a nil store returns{" "}
            <code>INVALID_CONFIG</code> (<code>autherr.CodeInvalidConfig</code>).
          </li>
          <li>
            Service methods: <code>Record</code>, <code>RecordTx</code>,{" "}
            <code>LogRecorded</code>, and <code>List</code> (
            <code>audit/service.go:32-42</code>).
          </li>
          <li>
            Store surface: <code>db.AuditStore.AuditLogs() db.AuditLogStore</code>{" "}
            (<code>db/store.go:387-389</code>); <code>db.Store</code> embeds{" "}
            <code>AuditStore</code> and exposes <code>AuditLogs()</code> (
            <code>db/store.go:399</code>).
          </li>
          <li>
            Table: <code>audit_logs</code> (<code>db/gorm/models.go:431</code>).
          </li>
          <li>
            Migration: <code>000016_create_audit_logs</code> (up and down), with
            MySQL variants under <code>db/gorm/migrations/mysql</code>.
          </li>
        </ul>
        <p>
          <code>RecordTx</code> validates and writes through a
          caller-supplied transactional store without logging; call{" "}
          <code>LogRecorded</code> only after the surrounding transaction
          commits (audit/service.go:34-40).
        </p>
      </Section>

      <Callout variant="info" title="Go API and error reference">
        <p>
          The full <code>audit</code> package surface now lives in{" "}
          <Link href="/docs/api-reference/security-storage#audit-security-event-log">
            API: Security &amp; Storage
          </Link>
          ; every code this guide can return is catalogued in{" "}
          <Link href="/docs/error-reference#audit-logs">Error Reference → Audit logs</Link>
          .
        </p>
      </Callout>

      <Section title="Referenced domain types">
        <Code
          lang="go"
          code={`// db/models.go:331-339
type AuditLog struct {
	ID        uuid.UUID
	UserID    uuid.UUID
	EventType string
	IPAddress string
	UserAgent string
	Metadata  string
	CreatedAt time.Time
}

// db/models.go:354-359
type AuditLogFilter struct {
	UserID    uuid.UUID
	EventType string
	Limit     int
	Offset    int
}`}
        />
        <p>
          The store surface is{" "}
          <code>db.AuditStore.AuditLogs() db.AuditLogStore</code>{" "}
          (db/store.go:387-389); the full <code>db.Store</code> embeds the bundle
          and exposes <code>AuditLogs()</code> (db/store.go:399).
        </p>
        <p>
          Identifiers use <code>github.com/google/uuid</code>{" "}
          <code>uuid.UUID</code> (v1.6.0, intentionally retained as the v1
          identifier type); <code>uuid.Nil</code> is the unset sentinel.
        </p>
        <p>
          <code>AuditLog</code> is the secret-free record; the password and token
          fields live on other models, not here.
        </p>
      </Section>

      <Section title="Listing endpoint">
        <p>
          The route sits behind <code>RequireAuth</code> plus CSRF ({" "}
          <code>handler/handler.go:556-560</code>; <code>sessionWrap</code> is
          auth then CSRF at 507-509). <code>Cache-Control: no-store</code> is
          set twice on purpose: by the route wrapper (558) and by the handler
          itself (handler/audit.go:61).
        </p>
        <p>
          See the{" "}
          <Link
            href="/docs/endpoints/audit-logs#list-audit-logs"
            className="text-emerald-400 hover:underline"
          >
            audit log endpoint reference
          </Link>{" "}
          for the query parameters, response shape, and error mapping.
        </p>
        <p>
          Page with the exported bounds. Never send an unbounded limit or
          offset:
        </p>
        <Code
          lang="go"
          filename="paging.go"
          code={`const limit = audit.DefaultLimit

offset := 0
for {
	page, err := auditSvc.List(ctx, db.AuditLogFilter{
		UserID: uid,
		Limit:  limit,
		Offset: offset,
	})
	if err != nil {
		return err
	}
	for _, entry := range page {
		slog.InfoContext(ctx, entry.EventType,
			"audit_id", entry.ID,
			"created_at", entry.CreatedAt,
		)
	}
	if len(page) < limit || offset >= audit.MaxOffset {
		break
	}
	offset += len(page)
}`}
        />
      </Section>

      <Section title="Validation and bounds">
        <p>
          Every write goes through <code>prepareEntry</code>{" "}
          (audit/service.go:84-118):
        </p>
        <KeyTable
          rows={[
            ["Nil entry or empty event_type", "VALIDATION_ERROR (audit/service.go:85-87)."],
            ["IP address and user agent", "Truncated at a UTF-8 boundary to 64 and 512 bytes (audit/service.go:88-89; truncateUTF8 at 109-118)."],
            ["event_type too long", "More than 128 bytes is VALIDATION_ERROR (audit/service.go:90-92)."],
            ["Post-truncation checks", "audit/service.go:93-98 enforce the same caps after truncation; in practice they cannot fire. Treat 64/512 bytes as the contract, not the quirk."],
            ["Generated fields", "ID and CreatedAt are filled when zero (audit/service.go:99-104)."],
            ["List requires a user", "audit/service.go:129-131 · VALIDATION_ERROR; stores also reject a filter with no user ID (CHANGELOG.md:64)."],
            ["Sources", "CHANGELOG.md:58-68."],
          ]}
        />
      </Section>

      <Section title="Rate limits">
        <p>
          <Link
            href="/docs/endpoints/audit-logs#rate-limits"
            className="text-emerald-400 hover:underline"
          >
            Rate limits for /auth/audit-logs →
          </Link>
        </p>
      </Section>

      <Section title="Privacy">
        <KeyTable
          rows={[
            ["Metadata", "Never carries tokens, passwords, or full addresses."],
            ["IP address and user agent", "Stored for security review and capped at 64 and 512 bytes (audit/service.go:26-28,88-89)."],
            ["Server logs", "On record, the service logs event_type, user_id, and ip through slog (audit/service.go:120-126). The logs are not IP-free."],
            ["User scope", "A caller can only list their own rows because List requires a user ID and the handler supplies the authenticated one."],
          ]}
        />
        <Callout variant="security" title="Audit rows are sensitive, logs doubly so">
          <p>
            Treat both the stored IP and user agent and the emitted log line as
            personal data. Retain them for a bounded period, restrict who can
            read them, and never add tokens or passwords to metadata.
          </p>
        </Callout>
      </Section>
    </div>
  );
}
