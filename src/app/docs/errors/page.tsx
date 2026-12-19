import Link from "next/link";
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
autherr.WriteJSON(w, err)

// Sentinels unwrap cleanly with stdlib errors.Is without leaking internals:
if errors.Is(err, autherr.ErrEmailAlreadyExists) {
    // still respond 200 — anti-enumeration, never the raw sentinel
}`}
        />
        <p>
          A nil error writes the sanitized{" "}
          <code>500 INTERNAL_ERROR</code> envelope:{" "}
          <code>autherr.WriteJSON(w, nil)</code> substitutes{" "}
          <code>New(CodeInternalError, &quot;internal server error&quot;, nil)</code>
          , and <code>(*autherr.Error)(nil).HTTPStatus()</code> returns{" "}
          <code>500</code>. The removed v0.7.0 alias sentinels map to canonical
          names:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>ErrInvalidCookieName</code> →{" "}
            <code>ErrSessionCookieNameInvalid</code>
          </li>
          <li>
            <code>ErrInvalidCookiePath</code> →{" "}
            <code>ErrSessionCookiePathInvalid</code>
          </li>
          <li>
            <code>ErrInvalidCookieDomain</code> →{" "}
            <code>ErrSessionCookieDomainInvalid</code>
          </li>
          <li>
            <code>ErrInvalidSession</code> → <code>ErrSessionInvalid</code>
          </li>
        </ul>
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
    autherr.WriteJSON(w, err) // 503 DATABASE_UNAVAILABLE
}`}
        />
      </Section>
      <Section title="Strict request decoding">
        <p>
          The shared <code>decodeJSON</code> request decoder rejects JSON
          bodies carrying undeclared fields and returns a validation error (
          <code>400 VALIDATION_ERROR</code>) instead of silently ignoring them.
          Auth, magic-link, and TOTP handlers all use it, so every handler
          applies the same strict field checking.
        </p>
      </Section>
      <Section title="Request timeout">
        <p>
          The <code>RequestTimeout</code> middleware responds{" "}
          <code>503</code> with a fixed body when a request exceeds{" "}
          <code>cfg.RequestTimeout</code>:
        </p>
        <Code
          code={`{"code":"INTERNAL_ERROR","message":"request timed out"}`}
        />
      </Section>
      <Section title="Handler envelopes">
        <p>
          The user and audit handlers use <code>autherr.WriteJSON</code> like
          every other handler, so no handler family emits an ad-hoc{" "}
          <code>{`{"error"}`}</code> body. Server failures keep the generic
          message, and known auth errors keep their canonical status.
        </p>
      </Section>
      <Section title="Core mappings">
        <KeyTable
          rows={[
            ["DATABASE_UNAVAILABLE → 503", "Pool exhaustion or unreachable database."],
            ["NOT_FOUND → 404", "Unknown route or resource."],
            ["METHOD_NOT_ALLOWED → 405", "Wrong HTTP method for a known route."],
            ["Internal / generic → 500", "Sanitized as INTERNAL_ERROR on the wire."],
            ["INVALID_CONFIG (nil store) → 500", "goauth.NewWithStore and service constructors return CodeInvalidConfig for a nil store (sanitized)."],
          ]}
        />
        <p>
          Exception: <code>totp.RewrapSecrets</code> keeps{" "}
          <code>DATABASE_ERROR</code> (<code>totp/rewrap.go:44</code>).
        </p>
        <p>
          Full catalogue of codes and statuses:{" "}
          <Link
            href="/docs/error-reference"
            className="text-emerald-300 hover:underline"
          >
            Error reference
          </Link>
          .
        </p>
      </Section>
    </div>
  );
}
