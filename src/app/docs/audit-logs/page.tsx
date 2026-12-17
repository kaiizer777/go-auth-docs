import type { Metadata } from "next";
import {
  Callout,
  Code,
  EndpointTable,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "Audit logs: Overview & Wiring — go-auth",
  description:
    "Bounded, user-scoped audit queries in go-auth 0.6.0: GET /auth/audit-logs, limit and offset caps, empty-array responses, UTF-8-safe field truncation, and per-user and per-IP rate limits.",
};

export default function AuditLogsPage() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="Overview & Wiring"
        lede="Bounded, user-scoped audit queries in go-auth 0.6.0: list only your own security events through GET /auth/audit-logs, with hard limit and offset caps, UTF-8-safe field truncation, and per-user plus per-IP rate limits."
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

      <Section title="API surface (audit, full reference)">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/audit
          </code>
          . The package has one non-test file,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            audit/service.go
          </code>
          . Every exported declaration appears once below with its source
          location.
        </p>
        <Code
          lang="go"
          code={`// audit/service.go:15-29
const (
	DefaultLimit      = 50              // :17
	MaxLimit          = 100             // :19
	MaxOffset         = MaxLimit * MaxLimit // :21, 10,000
	MaxEventTypeBytes = 128             // :24
	MaxIPAddressBytes = 64              // :26
	MaxUserAgentBytes = 512             // :28
)

// audit/service.go:32-42
type Service interface {
	Record(ctx context.Context, entry *db.AuditLog) error // :33
	// RecordTx validates and persists entry through store without logging.
	RecordTx(ctx context.Context, store db.AuditLogStore, entry *db.AuditLog) error // :37
	// LogRecorded emits the success log for a committed entry.
	LogRecorded(ctx context.Context, entry *db.AuditLog) // :40
	List(ctx context.Context, filter db.AuditLogFilter) ([]*db.AuditLog, error) // :41
}

// audit/service.go:49-54
func NewService(store db.Store) (Service, error)`}
        />
        <p>
          <strong className="text-zinc-200">Sentinel errors:</strong> the
          package exports none at v0.6.0. Failures surface as{" "}
          <code>autherr</code> codes instead:
        </p>
        <KeyTable
          rows={[
            ["VALIDATION_ERROR", "audit/service.go:69,86,91,94,97,130 · nil transactional store, nil entry or empty event_type, oversized event_type/IP/user agent, and a list filter with no user ID."],
            ["DATABASE_ERROR", "audit/service.go:51 · nil store; also propagated from store errors."],
          ]}
        />
      </Section>

      <Section title="Handler and root wiring">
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
            ["goauth.Auth.Audit audit.Service", "goauth.go:57 · the service is exposed on the root Auth struct."],
            ["goauth.WithAuditRateLimiters / WithAuditIPRateLimiters", "goauth.go:348,359 · root options for the audit limiters."],
            ["Service construction", "goauth.go:483-486 · audit.NewService(store)."],
          ]}
        />
      </Section>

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

      <Section title="Endpoint">
        <EndpointTable
          rows={[
            ["GET", "/auth/audit-logs", "List the authenticated user's audit entries. Requires a session plus CSRF; response is never cached."],
          ]}
        />
        <p>
          The route sits behind <code>RequireAuth</code> plus CSRF ({" "}
          <code>handler/handler.go:666-670</code>; <code>sessionWrap</code> is
          auth then CSRF at 621-623). <code>Cache-Control: no-store</code> is
          set twice on purpose: by the route wrapper (668) and by the handler
          itself (handler/audit.go:65).
        </p>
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

      <Section title="Service and store">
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
          (handler/audit.go:48-49). Wire them with the handler or root options
          listed in the wiring section.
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
