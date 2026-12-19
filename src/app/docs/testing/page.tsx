import { Code, KeyTable, PageHeader, Section } from "@/components";

export default function Testing() {
  return (
    <div>
      <PageHeader
        kicker="Reference"
        title="Testing & verification"
        lede="How GO-Auth proves itself: unit suites per package, real-PostgreSQL integration, cross-engine matrix, security regression, and e2e journeys."
      />
      <Section title="Unit suites">
        <p>
          Root{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            go test ./...
          </code>{" "}
          runs zero-DB unit tests backed by{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            internal/memstore
          </code>
          . The{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            integration
          </code>
          ,{" "}
          <code className="font-mono text-[13px] text-zinc-200">e2e</code>,{" "}
          <code className="font-mono text-[13px] text-zinc-200">matrix</code>,
          and{" "}
          <code className="font-mono text-[13px] text-zinc-200">security</code>{" "}
          suites live in the standalone{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            github.com/kaiizer777/go-auth/tests
          </code>{" "}
          submodule (<code className="font-mono text-[13px] text-zinc-200">v0.7.0</code>,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            cd tests &amp;&amp; go test ./...
          </code>
          ).
        </p>
        <KeyTable
          rows={[
            ["config", "Defaults, env overrides, BaseURL rules, pool limits, RedactURL across postgres/MySQL/Mongo."],
            ["crypto", "RFC 9106 Argon2id vectors, 32-byte token entropy, SHA-256 digests, blocklist matching."],
            ["session / csrf / ratelimit", "Dual timeouts, token rotation, Double Submit validation, window + dimension isolation."],
            ["oauth (all providers)", "PKCE/state engines, per-provider URL/exchange/userinfo parsing against mock servers."],
            ["totp", "AES-GCM round-trip, ±1-step validation, backup hash/consume, challenge token lifecycle."],
          ]}
        />
      </Section>
      <Section title="Integration (real PostgreSQL)">
        <KeyTable
          rows={[
            ["auth / session", "End-to-end signup → verify → login → rotation → revocation with single-use enforcement."],
            ["csrf_auth", "Double Submit enforcement across every state-changing route."],
            ["oauth flows", "Full flows against mock identity providers, incl. verified-email linking."],
            ["totp", "Migration up/down plus enroll → confirm → verify → backup → disable over HTTP."],
          ]}
        />
      </Section>
      <Section title="Cross-engine matrix">
        <KeyTable
          rows={[
            ["Engines", "PostgreSQL 16, MySQL 8, MongoDB 6 behind one fixture harness."],
            ["Coverage", "User lifecycle, concurrent sessions, TOTP security, OAuth linking, transaction atomicity."],
            ["Negative paths", "SQL/BSON injection as literal data, midway-fault rollback, hard-delete verification."],
          ]}
        />
      </Section>
      <Section title="Handler-level check">
        <p>
          Spin the real handler (either{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            auth.Handler()
          </code>{" "}
          or the pure-assembler{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            handler.New(cfg, authSvc, ...)
          </code>
          ) over httptest and assert the{" "}
          <code className="font-mono text-[13px] text-zinc-200">autherr</code>{" "}
          wire envelope — code, status, and shape — not internals.
        </p>
        <Code
          code={`req := httptest.NewRequest(http.MethodPost, "/auth/login", strings.NewReader(payload))
req.Header.Set("Content-Type", "application/json")
rec := httptest.NewRecorder()

auth.Handler().ServeHTTP(rec, req)

if rec.Code != http.StatusUnauthorized {
    t.Fatalf("want 401, got %d: %s", rec.Code, rec.Body.String())
}
// Body is always {"code","message"} — assert the code, never a secret field.`}
        />
      </Section>
      <Section title="Security regression">
        <KeyTable
          rows={[
            ["log_leak", "Full lifecycle under an in-memory slog buffer; zero credentials, tokens, or headers escape."],
            ["asvs_l1", "OWASP L1: headers, CSRF, rate limits, anti-enumeration timing, session flags, audit events."],
            ["oauth_security", "Pre-hijacking, link conflicts, state fixation, PKCE tampering, replay rejection."],
            ["totp_security + e2e", "11 replay/limit scenarios, 5-way concurrent replay barrier, full enrollment→disable journeys."],
          ]}
        />
      </Section>
    </div>
  );
}
