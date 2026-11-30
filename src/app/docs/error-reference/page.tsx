import { Callout, Code, EndpointTable, PageHeader, Section } from "@/components";

export default function ErrorReference() {
  return (
    <div>
      <PageHeader
        kicker="Reference"
        title="Error reference"
        lede="Every typed error code, its HTTP status, and the single wire envelope. Codes are stable API; messages are human-readable and safe to display."
      />
      <Section title="Wire envelope">
        <Code
          code={`// Every failure looks like this — one shape, no secret fields.
{"code": "INVALID_CREDENTIALS", "message": "..."}`}
        />
        <p>
          Handlers serialize with errors.WriteHTTP, which sets the mapped
          status and the JSON body. Domain sentinels support errors.Unwrap for
          cause tracing that never reaches the client.
        </p>
      </Section>
      <Section title="Config & infra">
        <EndpointTable
          rows={[
            ["503", "DATABASE_UNAVAILABLE", "Pool exhausted or database unreachable."],
            ["400", "DATABASE_UNSUPPORTED", "Unknown DatabaseType value."],
            ["501", "TRANSACTION_UNSUPPORTED", "Standalone MongoDB without the dev opt-in."],
            ["500", "DATABASE_ADAPTER_FAILED", "Sanitized to INTERNAL_ERROR on the wire."],
            ["500", "INTERNAL_ERROR", "Generic fallback; details stay server-side."],
            ["500", "DATABASE_ERROR / MIGRATION_FAILED", "Storage failure vs failed migration (default mapping)."],
            ["404", "NOT_FOUND", "Unknown route or resource."],
            ["405", "METHOD_NOT_ALLOWED", "Wrong method for a known route."],
            ["500", "INVALID_CONFIG", "Rejected Config value (pool, CORS, headers, TOTP, OAuth)."],
          ]}
        />
      </Section>
      <Section title="Auth & sessions">
        <EndpointTable
          rows={[
            ["401", "INVALID_CREDENTIALS", "Bad email/password; timing-equalized."],
            ["401", "UNAUTHENTICATED", "Missing or invalid authentication."],
            ["409", "USER_ALREADY_EXISTS / EMAIL_ALREADY_EXISTS", "Duplicate registration."],
            ["404", "USER_NOT_FOUND", "No user matches the lookup."],
            ["400", "INVALID_TOKEN / TOKEN_EXPIRED", "Unknown/consumed token vs lapsed TTL."],
            ["400", "PASSWORD_TOO_SHORT / TOO_LONG", "Outside the 8–128 rune policy window."],
            ["400", "PASSWORD_TOO_COMMON", "Hit on the top-3,000 blocklist."],
            ["400", "INVALID_EMAIL / VALIDATION_ERROR", "Malformed input payload."],
            ["404", "TOKEN_NOT_FOUND", "No stored token matches the digest."],
            ["401", "SESSION_NOT_FOUND / EXPIRED / INVALID", "Unknown digest, elapsed timeout, or invalidated session."],
            ["401", "MFA_REQUIRED / MFA_INVALID_CODE", "Challenge token needed vs wrong code in the MFA step."],
          ]}
        />
      </Section>
      <Section title="Security">
        <EndpointTable
          rows={[
            ["403", "CSRF_TOKEN_MISSING / CSRF_TOKEN_INVALID", "Absent, mismatched, or tampered Double Submit token."],
            ["429", "RATE_LIMIT_EXCEEDED", "Sliding-window budget gone; honor Retry-After."],
            ["500", "EMAIL_HOOK_NIL / EMAIL_DISPATCH_FAILED / EMAIL_DISPATCH_TIMEOUT", "Log-correlation only; never sent on the wire (default 500 if ever surfaced)."],
          ]}
        />
      </Section>
      <Section title="OAuth">
        <EndpointTable
          rows={[
            ["403", "OAUTH_STATE_INVALID", "Missing, tampered, or replayed state."],
            ["400", "OAUTH_CALLBACK_FAILED", "Callback handling failed before exchange."],
            ["400", "OAUTH_CODE_INVALID", "Provider rejected the code exchange."],
            ["400", "OAUTH_EMAIL_UNVERIFIED", "No verified email asserted; fail closed."],
            ["400", "OAUTH_EMAIL_REQUIRED", "X withheld email; no linkable session."],
            ["400", "OAUTH_TENANT_INVALID", "Untrusted Microsoft tenant blocked."],
            ["409", "OAUTH_ACCOUNT_ALREADY_LINKED", "Provider account already linked to a user."],
            ["409", "OAUTH_ACCOUNT_LINK_CONFLICT", "Local unverified account blocks auto-link."],
            ["404", "OAUTH_PROVIDER_NOT_FOUND", "Unknown provider segment."],
            ["404", "OAUTH_ACCOUNT_NOT_LINKED", "No linked account for this provider user."],
            ["401", "OAUTH_ID_TOKEN_INVALID", "JWKS/JWT validation failed."],
            ["401", "OAUTH_REAUTH_REQUIRED", "Stored tokens unusable; user must sign in again."],
            ["500", "OAUTH_TOKEN_DECRYPTION_FAILED", "Stored OAuth tokens cannot be decrypted."],
            ["501", "OAUTH_REFRESH_UNSUPPORTED", "Provider has no refresh flow configured."],
            ["502", "OAUTH_PROVIDER_ERROR / TOKEN_EXCHANGE_FAILED", "Provider-side failure."],
            ["429", "OAUTH_RATE_LIMIT_EXCEEDED", "Provider throttled the exchange."],
          ]}
        />
      </Section>
      <Section title="TOTP">
        <EndpointTable
          rows={[
            ["400", "TOTP_NOT_ENROLLED", "Verified before any enrollment exists."],
            ["409", "TOTP_ALREADY_ENABLED", "Enroll attempted while 2FA is already on."],
            ["400", "TOTP_CODE_INVALID / TOTP_CODE_REPLAYED", "Wrong code vs already-consumed code."],
            ["400", "TOTP_BACKUP_CODE_INVALID", "Unknown or spent backup code."],
            ["401", "MFA_REQUIRED", "Password passed; challenge token needed."],
            ["401", "TWO_FACTOR_TOKEN_INVALID / EXPIRED", "Bad token vs over-10-minute token."],
            ["403", "EMAIL_NOT_VERIFIED", "Enrollment before address verification."],
            ["429", "TOTP_RATE_LIMIT_EXCEEDED", "Dual-key TOTP budget exhausted."],
            ["429", "TWO_FACTOR_MAX_ATTEMPTS_EXCEEDED", "Challenge-token attempt budget exhausted."],
          ]}
        />
        <Callout variant="security" title="Leak-tested mapping">
          <p>
            A dedicated security suite asserts that raw passwords, hashes,
            tokens, session IDs, CSRF tokens, and Authorization/Cookie headers
            never appear in any of these responses or in slog output.
          </p>
        </Callout>
      </Section>
    </div>
  );
}
