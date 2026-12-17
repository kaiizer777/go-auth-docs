import type { Metadata } from "next";
import {
  Callout,
  Code,
  EndpointTable,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "Magic links · Landing & Client Flow — go-auth",
  description:
    "The magic-link HTTP surface in go-auth 0.6.0: token landing shell, fragment exchange, verify responses, TOTP handoff, rate limits, hooks, audit events, and errors.",
};

export default function MagicLinksLandingClientFlow() {
  return (
    <div>
      <PageHeader
        kicker="Guides · Magic links"
        title="Landing & Client Flow"
        lede="The HTTP side of magic links: the token-free landing shell, the browser fragment exchange, verify responses and TOTP handoff, rate limits, hooks, audit events, and errors."
      />

      <Section title="Endpoints">
        <EndpointTable
          rows={[
            [
              "POST",
              "/auth/magic-link",
              "Pre-auth CSRF; strict JSON {\"email\"}; 200 generic message; 429 on rate limit; MAGIC_LINK_NOT_ENABLED when disabled (handler/handler.go:612; handler/magic_link.go:81-110).",
            ],
            [
              "GET",
              "/auth/magic-link/verify",
              "Token-free landing shell, registered raw with no CSRF, served by Handler.ServeMagicLinkLanding (handler/handler.go:613-614; handler/auth.go:1002). The token rides in the URL fragment and is exchanged client-side by the bundled /auth/email-link.js (served at handler/handler.go:593-596).",
            ],
            [
              "POST",
              "/auth/magic-link/verify",
              "Pre-auth CSRF; strict JSON {\"token\"}; cookie session or TOTP handoff; Cache-Control: no-store, private (handler/handler.go:615; handler/magic_link.go:113-158; cache header at 114).",
            ],
          ]}
        />
        <p>
          Both POST bodies are decoded by the shared{" "}
          <code className="font-mono text-[13px] text-zinc-200">decodeJSON</code>
          , which rejects unknown fields and trailing data.
        </p>
        <div className="space-y-2">
          <JsonDrawer
            title="POST /auth/magic-link"
            status={200}
            statusLabel="OK"
            data={{
              message:
                "If an account exists for that email, a magic link has been sent.",
            }}
          />
          <JsonDrawer
            title="POST /auth/magic-link/verify (TOTP handoff)"
            status={200}
            statusLabel="OK"
            data={{
              two_factor_required: true,
              challenge_token: "challenge-token-placeholder",
              expires_in: 600,
            }}
          />
          <JsonDrawer
            title="POST /auth/magic-link/verify (cookie session)"
            status={200}
            statusLabel="OK"
            data={{
              user: {
                ID: "6f1c2a9e-0000-4000-8000-000000000001",
                Email: "you@example.com",
                CredentialVersion: 3,
                EmailVerified: true,
                CreatedAt: "2026-12-01T10:00:00Z",
                UpdatedAt: "2026-12-01T10:00:00Z",
              },
              session: {
                id: "6f1c2a9e-0000-4000-8000-000000000002",
                user_id: "6f1c2a9e-0000-4000-8000-000000000001",
                session_type: "cookie",
                created_at: "2026-12-01T10:00:00Z",
                expires_at: "2026-12-02T10:00:00Z",
              },
            }}
          />
        </div>
        <Callout variant="info" title="expires_in is derived">
          <p>
            The TOTP handoff TTL is{" "}
            <code className="font-mono text-[12px]">
              TOTP.ChallengeTokenTTL
            </code>{" "}
            in seconds, falling back to 300 when unset
            (handler/magic_link.go:137-147).
          </p>
        </Callout>
      </Section>

      <Section title="Client exchange contract">
        <p>
          The landing page is a token-free shell: the token arrives only in the URL fragment and is exchanged in the browser before any authenticated state exists.
        </p>
        <KeyTable
          rows={[
            ["Landing URL", "{BaseURL}/auth/magic-link/verify#token={token} (email/email.go:59-61). The fragment is not sent to the server, so the shell and its access log never see the token."],
            ["Shell route", "GET /auth/magic-link/verify is registered raw, without CSRF (handler/handler.go:613-614; handler/auth.go:1002)."],
            ["Exchange asset", "/auth/email-link.js is served pre-auth by the handler (handler/handler.go:593-596) and reads the fragment in the browser."],
            ["Verify request", "POST /auth/magic-link/verify sends strict JSON {\"token\"} under pre-auth CSRF (handler/handler.go:615; handler/magic_link.go:113-158)."],
            ["Verify response", "Cookie session or TOTP challenge, both with Cache-Control: no-store, private (handler/magic_link.go:114,137-147)."],
          ]}
        />
        <Callout variant="security" title="Keep the token in the fragment">
          <p>
            A landing URL with the token in the query string would place it in request lines, access logs, and Referer headers. The documented shape is the fragment only.
          </p>
        </Callout>
      </Section>

      <Section title="TOTP handoff">
        <p>
          When TOTP is enabled for the user, Verify does not mint a session.
          It issues a challenge token instead and returns{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            RequiresTOTP
          </code>{" "}
          plus{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            ChallengeToken
          </code>{" "}
          (magiclink/service.go:217-240).
        </p>
        <Code
          lang="json"
          code={`// POST /auth/magic-link/verify  {"token":"<from the URL fragment>"}
// → 200 (handler/magic_link.go:137-147)
{"two_factor_required":true,"challenge_token":"...","expires_in":600}

// The user then completes the ordinary TOTP flow:
// POST /auth/totp/verify → session issued (cookie mode sets the cookie)`}
        />
        <p>
          Terminal TOTP challenge errors require requesting a new magic link
          (CHANGELOG.md:40). The challenge token is short-lived and is not a
          session.
        </p>
      </Section>

      <Section title="Rate limits">
        <KeyTable
          rows={[
            [
              "Initiate — IP first",
              "magiclink_initiate_ip: limiter runs before the email limiter (handler/magic_link.go:93-100).",
            ],
            [
              "Initiate — email",
              "magiclink: keyed by the normalized address (handler/magic_link.go:97).",
            ],
            [
              "Verify",
              "magiclink_verify_ip: keyed by client IP (handler/magic_link.go:127-130).",
            ],
            [
              "Excess",
              "429 RATE_LIMIT_EXCEEDED written by autherr.WriteJSON (94, 98, 128). No Retry-After header is set.",
            ],
          ]}
        />
        <p>
          Limits default to 5 initiations per email and 20 per IP in a 15m
          window (config/config.go:245-248). The verify route reuses the IP
          limiter with its own{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            magiclink_verify_ip:
          </code>{" "}
          key, so its budget is counted separately from initiation.
        </p>
      </Section>

      <Section title="Hooks and audit">
        <KeyTable
          rows={[
            [
              "OnMagicLinkRequested",
              "magiclink/service.go:154-160 — fires after a successful dispatch.",
            ],
            [
              "OnMagicLinkVerified",
              "magiclink/service.go:227-233 in the TOTP branch and 248-255 in the session branch.",
            ],
            [
              "OnMagicLinkFailed",
              "magiclink/service.go:352-358 — emitted by emitFailure with the failure reason.",
            ],
            [
              "hooks.Hooks fields",
              "hooks/hooks.go:51-53 — OnMagicLinkRequested, OnMagicLinkVerified, OnMagicLinkFailed.",
            ],
            [
              "magic_link.requested",
              "Audit event at magiclink/service.go:161.",
            ],
            [
              "magic_link.verified",
              "Audit event with {\"requires_totp\":true} at 234 or {\"requires_totp\":false} at 256.",
            ],
            [
              "magic_link.failed",
              "Audit event with {\"reason\":\"<reason>\"} at 359.",
            ],
          ]}
        />
        <p>
          recordAudit (magiclink/service.go:362-379) writes only when an audit
          service was supplied; a failed audit write is logged as a warning and
          never fails the request.
        </p>
      </Section>

      <Section title="Errors">
        <KeyTable
          rows={[
            [
              "400 MAGIC_LINK_NOT_ENABLED",
              "Feature disabled (magiclink/service.go:93,166-167).",
            ],
            [
              "400 MAGIC_LINK_TOKEN_INVALID",
              "Invalid, expired, replayed, or address-changed token (magiclink/service.go:174,185).",
            ],
            [
              "400 INVALID_EMAIL",
              "Empty email (magiclink/service.go:98; handler/magic_link.go:88).",
            ],
            [
              "400 INVALID_TOKEN",
              "Empty token in the verify body (handler/magic_link.go:122).",
            ],
            [
              "409 EMAIL_ALREADY_EXISTS",
              "Mailbox-proof claim conflict (magiclink/service.go:270-271).",
            ],
            [
              "429 RATE_LIMIT_EXCEEDED",
              "Limiter exceeded (handler/magic_link.go:94,98,128).",
            ],
            [
              "500 DATABASE_ERROR / INTERNAL_ERROR",
              "Store or token-generation failures (magiclink/service.go:113,188,281).",
            ],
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
      </Section>
    </div>
  );
}
