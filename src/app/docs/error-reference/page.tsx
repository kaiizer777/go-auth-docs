import Link from "next/link";
import {
  Callout,
  Code,
  EndpointTable,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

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
          Handlers serialize with <code>autherr.WriteJSON</code>, which sets
          the mapped status and the JSON body. The <code>WriteHTTP</code>{" "}
          forwarder was removed in v0.7.0.
        </p>
        <p>
          Domain sentinels implement <code>Unwrap()</code> for stdlib{" "}
          <code>errors.Is</code>, <code>errors.As</code>, and{" "}
          <code>errors.Unwrap</code> cause tracing that never reaches the
          client. Go code uses CamelCase constants (such as{" "}
          <code>autherr.CodeInvalidCredentials</code>) and sentinels (such as{" "}
          <code>autherr.ErrBackupCodeInvalid</code>); the wire JSON{" "}
          <code>code</code> field remains <code>UPPER_SNAKE_CASE</code>.
        </p>
        <p>
          The user and audit handlers use this same envelope, so there is no
          separate <code>{`{"error"}`}</code> shape to document.
        </p>
        <Callout
          variant="warning"
          title="Fail-closed nil writers & removed v0.7.0 aliases"
        >
          <p>
            <code>(*autherr.Error)(nil).HTTPStatus()</code> returns{" "}
            <code>500</code> (<code>http.StatusInternalServerError</code>) and{" "}
            <code>autherr.WriteJSON(w, nil)</code> substitutes{" "}
            <code>
              New(CodeInternalError, &quot;internal server error&quot;, nil)
            </code>{" "}
            and writes <code>500</code> with the sanitized envelope (previously{" "}
            <code>200</code>).
          </p>
          <p>The duplicate alias sentinels were removed in v0.7.0:</p>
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
        </Callout>
      </Section>
      <Section title="Raising typed errors">
        <Code
          code={`// New for fresh failures, Wrap to attach a cause without leaking it.
if cfg.BaseURL == "" {
    return autherr.New(autherr.CodeInvalidConfig, "BaseURL is required", nil)
}
if err := store.CreateUser(ctx, u); err != nil {
    return autherr.Wrap(err, autherr.CodeDatabaseAdapterFailed, "create user")
}
// WrapOverride when the mapped status must change (e.g. storage 500 → 503).
// Clients see only {"code","message"}; causes stay server-side via Unwrap.`}
        />
      </Section>
      <Section title="Config & infra">
        <EndpointTable
          rows={[
            ["503", "DATABASE_UNAVAILABLE", "Pool exhausted or database unreachable."],
            ["500", "DATABASE_UNSUPPORTED", "Unknown cfg.DatabaseType value."],
            ["501", "TRANSACTION_UNSUPPORTED", "Standalone MongoDB always fails closed; the former AllowNonTransactionalMongo opt-in is rejected with autherr.ErrInvalidConfig."],
            ["500", "DATABASE_ADAPTER_FAILED", "Sanitized to INTERNAL_ERROR on the wire."],
            ["500", "INTERNAL_ERROR", "Generic fallback; details stay server-side."],
            ["503", "INTERNAL_ERROR (request timeout)", "Request exceeded cfg.RequestTimeout; fixed message \"request timed out\" from the timeout middleware."],
            ["500", "DATABASE_ERROR / MIGRATION_FAILED", "Internal storage/migration codes; sanitized to INTERNAL_ERROR on the wire."],
            ["404", "NOT_FOUND", "Unknown route or resource."],
            ["405", "METHOD_NOT_ALLOWED", "Wrong method for a known route."],
            ["500", "INVALID_CONFIG", "Rejected Config value (internal; sanitized to INTERNAL_ERROR on the wire)."],
            ["500", "DATABASE_ERROR", "Storage failure propagated or emitted by services; sanitized to INTERNAL_ERROR on the wire."],
            ["500", "INVALID_CONFIG (nil store)", "Passing nil to goauth.NewWithStore or any service constructor returns CodeInvalidConfig (sanitized to INTERNAL_ERROR on the wire)."],
            ["500", "INVALID_CONFIG (rate limit window)", "Invalid rate limit window configuration."],
          ]}
        />
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>DATABASE_ERROR</code> propagated or emitted by services is
            sanitized to <code>INTERNAL_ERROR</code> on the wire (
            <code>magiclink/service.go:188,281</code>; passkey, user, and audit
            services propagate store errors unchanged).
          </li>
          <li>
            Passing nil to <code>goauth.NewWithStore</code> or any service
            constructor returns <code>CodeInvalidConfig</code> (sanitized to{" "}
            <code>INTERNAL_ERROR</code> on the wire). Exception:{" "}
            <code>totp.RewrapSecrets</code> (<code>totp/rewrap.go:44</code>)
            keeps <code>DATABASE_ERROR</code> for a nil store.
          </li>
          <li>
            <code>ErrRateLimitWindowInvalid</code> carries{" "}
            <code>
              &quot;rate limit window and cleanup tick cannot be negative&quot;
            </code>{" "}
            (<code>autherr/errors.go:303</code>); zero values select defaults of{" "}
            <code>15m</code> windows and <code>5m</code> cleanup tick.
          </li>
        </ul>
      </Section>
      <Section title="Auth & sessions">
        <EndpointTable
          rows={[
            ["401", "UNAUTHENTICATED", "Missing or invalid authentication credentials."],
            ["401", "INVALID_CREDENTIALS", "Bad email/password; timing-equalized."],
            ["404", "USER_NOT_FOUND", "No user matches the requested identifier."],
            ["409", "USER_ALREADY_EXISTS / EMAIL_ALREADY_EXISTS", "Duplicate registration."],
            ["400", "INVALID_TOKEN / TOKEN_EXPIRED", "Unknown/consumed token vs lapsed TTL."],
            ["404", "TOKEN_NOT_FOUND", "Referenced token record does not exist."],
            ["400", "PASSWORD_TOO_SHORT / TOO_LONG", "Outside the 8–128 rune policy window."],
            ["400", "PASSWORD_TOO_COMMON", "Hit on the top-3,000 blocklist."],
            ["400", "INVALID_EMAIL / VALIDATION_ERROR", "Malformed input payload."],
            ["401", "SESSION_INVALID / SESSION_REVOKED", "Missing/expired session (normalized to SESSION_INVALID) or invalidated session."],
            ["401", "MFA_REQUIRED", "Password passed; MFA challenge token needed."],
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
      <Section title="Passkeys / WebAuthn">
        <EndpointTable
          rows={[
            ["400", "WEBAUTHN_NOT_ENABLED", "Passkey support is not configured."],
            ["400", "WEBAUTHN_CHALLENGE_INVALID", "Unknown or malformed WebAuthn challenge."],
            ["400", "WEBAUTHN_CHALLENGE_EXPIRED", "WebAuthn challenge past its TTL."],
            ["401", "WEBAUTHN_VERIFICATION_FAILED", "Assertion or attestation verification failed."],
            ["401", "WEBAUTHN_SIGN_COUNT_INVALID", "Sign counter did not advance; possible cloned authenticator."],
            ["404", "WEBAUTHN_CREDENTIAL_NOT_FOUND", "No matching credential for the user."],
            ["409", "WEBAUTHN_CREDENTIAL_EXISTS", "Credential already registered."],
            ["400", "VALIDATION_ERROR", "Malformed ceremony response, name longer than 128 characters, or bad credential id (passkey/service.go:127,131,216,314; handler/passkey.go:268-272)."],
            ["401", "UNAUTHENTICATED", "No session on an authed route (handler/passkey.go:93,115,226,259)."],
            ["401", "INVALID_CREDENTIALS", "Failed verification, unknown user on login, or clone detected (passkey/service.go:160,255,267,281)."],
            ["400", "INVALID_TOKEN", "Expired or mismatched challenge (passkey/service.go:140,143,225)."],
          ]}
        />
        <p>HTTP status mapping: autherr/errors.go:123-137.</p>
        <p>
          Also possible:{" "}
          <Link href="/docs/error-reference#security">RATE_LIMIT_EXCEEDED</Link>{" "}
          (Security);{" "}
          <Link href="/docs/error-reference#config-infra">DATABASE_ERROR / INTERNAL_ERROR</Link>{" "}
          (Config &amp; infra).
        </p>
        <p>
          API:{" "}
          <Link href="/docs/api-reference/identity#passkey-webauthn-ceremonies-credentials">
            Identity &amp; Auth
          </Link>{" "}
          · Guide: <Link href="/docs/passkeys">Passkeys / WebAuthn</Link>
        </p>
      </Section>
      <Section title="Magic link">
        <EndpointTable
          rows={[
            ["400", "MAGIC_LINK_NOT_ENABLED", "Magic link support is not configured."],
            ["400", "MAGIC_LINK_TOKEN_INVALID", "Unknown, already-used, or tampered magic link token."],
            ["400", "MAGIC_LINK_TOKEN_EXPIRED", "Magic link token past its TTL."],
            ["400", "INVALID_EMAIL", "Empty email (magiclink/service.go:98; handler/magic_link.go:88)."],
            ["400", "INVALID_TOKEN", "Empty token in the verify body (handler/magic_link.go:122)."],
            ["409", "EMAIL_ALREADY_EXISTS", "Mailbox-proof claim conflict (magiclink/service.go:270-271)."],
          ]}
        />
        <p>
          Status mapping is centralized in{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr/errors.go:110-137
          </code>
          . The handler writes every service error through{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.WriteJSON
          </code>
          , so callers get the same {"{"}code, message{"}"} envelope as the rest
          of the library.
        </p>
        <p>
          Also possible:{" "}
          <Link href="/docs/error-reference#security">RATE_LIMIT_EXCEEDED</Link>{" "}
          (Security);{" "}
          <Link href="/docs/error-reference#config-infra">DATABASE_ERROR / INTERNAL_ERROR</Link>{" "}
          (Config &amp; infra).
        </p>
        <p>
          API:{" "}
          <Link href="/docs/api-reference/identity#magiclink-passwordless-email-links">
            Identity &amp; Auth
          </Link>{" "}
          · Guide: <Link href="/docs/magic-links">Magic links</Link>
        </p>
      </Section>
      <Section title="OAuth">
        <EndpointTable
          rows={[
            ["403", "OAUTH_STATE_INVALID", "Missing, tampered, or replayed state."],
            ["400", "OAUTH_CODE_INVALID", "Provider rejected the code exchange."],
            ["400", "OAUTH_EMAIL_UNVERIFIED", "No verified email asserted; fail closed."],
            ["400", "OAUTH_EMAIL_REQUIRED", "X withheld email; no linkable session."],
            ["400", "OAUTH_TENANT_INVALID", "Untrusted Microsoft tenant blocked."],
            ["400", "OAUTH_CALLBACK_FAILED", "OAuth callback processing failed."],
            ["409", "OAUTH_ACCOUNT_LINK_CONFLICT / OAUTH_ACCOUNT_ALREADY_LINKED", "Local unverified account or already-linked provider account."],
            ["400", "OAUTH_ACCOUNT_NOT_LINKED", "Provider account is not linked to this user."],
            ["404", "OAUTH_PROVIDER_NOT_FOUND", "Unknown provider segment."],
            ["401", "OAUTH_ID_TOKEN_INVALID", "JWKS/JWT validation failed."],
            ["401", "OAUTH_REAUTH_REQUIRED", "Provider requires fresh re-authentication."],
            ["400", "OAUTH_REFRESH_UNSUPPORTED", "Provider does not support token refresh."],
            ["500", "OAUTH_TOKEN_DECRYPTION_FAILED", "Internal decryption error; sanitized to INTERNAL_ERROR on the wire."],
            ["502", "OAUTH_PROVIDER_ERROR / OAUTH_TOKEN_EXCHANGE_FAILED", "Provider-side failure."],
            ["429", "OAUTH_RATE_LIMIT_EXCEEDED", "Provider throttled the exchange."],
          ]}
        />
      </Section>
      <Section title="TOTP">
        <EndpointTable
          rows={[
            ["400", "TOTP_NOT_ENROLLED", "Verified before any enrollment exists."],
            ["409", "TOTP_ALREADY_ENABLED", "Enroll attempted while 2FA is already on."],
            ["400", "TOTP_CODE_INVALID / TOTP_CODE_REPLAYED / MFA_INVALID_CODE", "Wrong code vs already-consumed code."],
            ["400", "TOTP_BACKUP_CODE_INVALID", "Unknown or spent backup code."],
            ["401", "MFA_REQUIRED", "Password passed; MFA challenge token needed."],
            ["401", "TWO_FACTOR_TOKEN_INVALID / EXPIRED", "Bad token vs over-10-minute token."],
            ["429", "TWO_FACTOR_MAX_ATTEMPTS_EXCEEDED", "2FA verification attempt budget exhausted."],
            ["403", "EMAIL_NOT_VERIFIED", "Enrollment before address verification."],
            ["429", "TOTP_RATE_LIMIT_EXCEEDED", "Dual-key TOTP budget exhausted."],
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
      <Section title="User management">
        <EndpointTable
          rows={[
            ["401", "UNAUTHENTICATED", "No session (handler/user.go:103-107,119-123,171-175)."],
            ["400", "VALIDATION_ERROR", "Bad body, bad email, or trailing data (handler/user.go:144-159; user/service.go:51,65,167)."],
            ["400", "INVALID_EMAIL", "Malformed or unclaimable address rejected before any transaction work (user/service.go:69-71)."],
            ["409", "EMAIL_ALREADY_EXISTS", "New address already claimed (user/service.go:89)."],
            ["404", "USER_NOT_FOUND / NOT_FOUND", "Store lookup misses, propagated through the store (user/service.go:53-55,79)."],
            ["500", "INTERNAL_ERROR", "Canonical envelope with details withheld (handler/user.go:205-209); nil audit service inside the transaction (user/service.go:153)."],
          ]}
        />
        <p>
          The canonical <code>{`{"code","message"}`}</code> envelope applies to
          every error response (CHANGELOG.md:16).
        </p>
        <p>
          Also possible:{" "}
          <Link href="/docs/error-reference#security">RATE_LIMIT_EXCEEDED</Link>{" "}
          (Security);{" "}
          <Link href="/docs/error-reference#config-infra">DATABASE_ERROR</Link>{" "}
          (Config &amp; infra).
        </p>
        <p>
          API:{" "}
          <Link href="/docs/api-reference/identity#user-profile-account-lifecycle">
            Identity &amp; Auth
          </Link>{" "}
          · Guide: <Link href="/docs/user-management">User management</Link>
        </p>
      </Section>
      <Section title="Hooks">
        <KeyTable
          rows={[
            ["Sentinel errors", "None at v0.7.0 (API Reference → Core & Config → Hooks)."],
            ["Non-blocking dispatch", "Always returns nil to the auth path; hook errors are logged (hooks/dispatcher.go:58-99,108-111)."],
            ["Blocking dispatch", "Returns the hook error to the caller (hooks/dispatcher.go:58-66,108-111)."],
            ["Panicking hook", "Recovered and converted to an error; blocking mode returns it to the caller (hooks/dispatcher.go:101-107)."],
            ["Shutdown with expired context", "Returns ctx.Err() when in-flight hooks do not finish in time (hooks/dispatcher.go:116-136)."],
          ]}
        />
        <p>
          API:{" "}
          <Link href="/docs/api-reference/core#hooks-lifecycle-dispatcher">
            Core &amp; Config
          </Link>{" "}
          · Guide: <Link href="/docs/hooks">Hooks</Link>
        </p>
      </Section>
      <Section title="Audit logs">
        <EndpointTable
          rows={[
            ["400", "VALIDATION_ERROR", "Invalid limit/offset bounds or a list filter without a user ID (audit/service.go:69,86,91,94,97,130)."],
            ["401", "UNAUTHENTICATED", "No session (handler/handler.go:666-670)."],
            ["429", "RATE_LIMIT_EXCEEDED", "Per-user or per-IP audit limiter exceeded (handler/audit.go:72-91)."],
          ]}
        />
        <p>
          Also possible:{" "}
          <Link href="/docs/error-reference#config-infra">DATABASE_ERROR</Link>{" "}
          (Config &amp; infra).
        </p>
        <p>
          API:{" "}
          <Link href="/docs/api-reference/security-storage#audit-security-event-log">
            Security &amp; Storage
          </Link>{" "}
          · Guide: <Link href="/docs/audit-logs">Audit logs</Link>
        </p>
        <p>
          Concepts: <Link href="/docs/errors">Error handling</Link>
        </p>
      </Section>
    </div>
  );
}
