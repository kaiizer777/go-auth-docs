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
type AuditOption func(*AuditHandler) // :23
func WithAuditHandlerIPResolver(resolver *ratelimit.IPResolver) AuditOption // :28
func WithAuditHandlerLimiters(limiter ratelimit.RateLimiter) AuditOption // :35
func WithAuditHandlerIPLimiters(limiter ratelimit.RateLimiter) AuditOption // :42
func NewAuditHandler(svc audit.Service, opts ...AuditOption) *AuditHandler // :50
func (ah *AuditHandler) ListAuditLogs(w http.ResponseWriter, r *http.Request) // :64`}
        />
        <KeyTable
          rows={[
            ["handler.WithAuditService(as audit.Service) Option", "handler/handler.go:174 · attaches the service that enables the audit route."],
            ["handler.WithAuditLimiters / WithAuditIPLimiters", "handler/handler.go:262,270 · user-tier and IP-tier limiters for the list route."],
            ["Route", "handler/handler.go:666-670 · GET /auth/audit-logs inside the session block; the wrapper sets Cache-Control: no-store at 668."],
            ["(*goauth.Auth).AuditService() audit.Service", "goauth.go:753 · fail-closed accessor for the unexported auditSvc field."],
            ["goauth.WithAuditRateLimiters / WithAuditIPRateLimiters", "goauth.go:348,359 · root options for the audit limiters."],
            ["Service construction", "goauth.go:483-486 · audit.NewService(store)."],
          ]}
        />
        <KeyTable
          rows={[
            ["audit.NewService(store)", "audit/service.go:48-54 · returns (Service, error); nil store is DATABASE_ERROR."],
            ["Service methods", "Record, RecordTx, LogRecorded, and List (audit/service.go:31-42)."],
            ["Store surface", "db.Store.AuditLogs() db.AuditLogStore (db/store.go:344)."],
            ["Table", "audit_logs (db/gorm/models.go:431)."],
            ["Migration", "000016_create_audit_logs (up and down), with MySQL variants under db/gorm/migrations/mysql."],
          ]}
        />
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
          <code>db.Store.AuditLogs() db.AuditLogStore</code> (db/store.go:344).{" "}
          <code>AuditLog</code> is the secret-free record; the password and
          token fields live on other models, not here.
        </p>
      </Section>

      <Section title="Listing endpoint">
        <p>
          The route sits behind <code>RequireAuth</code> plus CSRF ({" "}
          <code>handler/handler.go:666-670</code>; <code>sessionWrap</code> is
          auth then CSRF at 621-623). <code>Cache-Control: no-store</code> is
          set twice on purpose: by the route wrapper (668) and by the handler
          itself (handler/audit.go:65).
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
