import { Code, KeyTable, PageHeader, Section } from "@/components";

export default function Errors() {
  return (
    <div>
      <PageHeader
        kicker="Core"
        title="Error handling (P-1.MD)"
        lede="Typed error codes owned by a central errors package, with deterministic HTTP mapping and one wire envelope."
      />
      <Section title="Standard">
        <p>
          Errors are typed codes, never raw strings. The central module owns
          every code and the response envelope, shared across go-auth
          surfaces. Helpers support Go errors.Unwrap and cause tracing without
          leaking secrets to the client.
        </p>
      </Section>
      <Section title="Wire format">
        <Code
          code={`{\n  "code": "DATABASE_UNAVAILABLE",\n  "message": "database connection pool is exhausted"\n}`}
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
