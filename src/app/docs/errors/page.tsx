import { Code, KeyTable, PageHeader, Section } from "@/components";

export default function Errors() {
  return (
    <div>
      <PageHeader
        kicker="Concepts"
        title="Error handling"
        lede="Typed error codes owned by the central autherr package, with deterministic HTTP mapping and one wire envelope."
      />
      <Section title="Standard">
        <p>
          Errors are typed codes, never raw strings. The central{" "}
          <code>github.com/kaiizer777/go-auth/autherr</code> package owns
          every code and the response envelope, shared across GO-Auth
          surfaces. Custom errors implement <code>Unwrap() error</code> for
          stdlib <code>errors.Is</code>, <code>errors.As</code>, and{" "}
          <code>errors.Unwrap</code> cause tracing without leaking secrets to
          the client.
        </p>
      </Section>
      <Section title="Wire format">
        <Code
          code={`{\n  "code": "DATABASE_UNAVAILABLE",\n  "message": "database connection pool is exhausted"\n}`}
        />
      </Section>
      <Section title="Returning errors">
        <Code
          code={`// One call maps code → status → JSON envelope.
autherr.WriteHTTP(w, err)

// Sentinels unwrap cleanly with stdlib errors.Is without leaking internals:
if errors.Is(err, autherr.ErrEmailAlreadyExists) {
    // still respond 200 — anti-enumeration, never the raw sentinel
}`}
        />
      </Section>
      <Section title="Wrapping without leaking">
        <Code
          code={`// Wrap preserves the cause for logs while the wire keeps code+message.
func openPool(dsn string) error {
    if _, err := db.Open(dsn); err != nil {
        return autherr.Wrap(err, autherr.CodeDatabaseUnavailable, "open pool")
    }
    return nil
}

// Callers branch on the code and render one envelope —
// the wrapped cause stays server-side, never on the wire.
if err := openPool(dsn); err != nil {
    autherr.WriteHTTP(w, err) // 503 DATABASE_UNAVAILABLE
}`}
        />
      </Section>
      <Section title="Core mappings">
        <KeyTable
          rows={[
            ["DATABASE_UNAVAILABLE → 503", "Pool exhaustion or unreachable database."],
            ["NOT_FOUND → 404", "Unknown route or resource."],
            ["METHOD_NOT_ALLOWED → 405", "Wrong HTTP method for a known route."],
            ["Internal / generic → 500", "Sanitized as INTERNAL_ERROR on the wire."],
          ]}
        />
      </Section>
    </div>
  );
}
