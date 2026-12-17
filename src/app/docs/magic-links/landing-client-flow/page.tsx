import type { Metadata } from "next";
import Link from "next/link";
import { Callout, KeyTable, PageHeader, Section } from "@/components";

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
        <p>
          Route table, CSRF rules, request and response shapes, and the TOTP
          handoff live in the{" "}
          <Link
            href="/docs/endpoints/magic-links#route-summary"
            className="text-emerald-400 hover:underline"
          >
            Magic link endpoint reference
          </Link>
          .
        </p>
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
          The challenge response, its derived{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            expires_in
          </code>
          , and the follow-up TOTP flow are documented in the{" "}
          <Link
            href="/docs/endpoints/magic-links#totp-handoff"
            className="text-emerald-400 hover:underline"
          >
            Magic link endpoint reference
          </Link>
          .
        </p>
      </Section>

      <Section title="Rate limits">
        <p>
          Limiter keys, defaults, and the separate verify budget are documented
          in the{" "}
          <Link
            href="/docs/endpoints/magic-links#rate-limits"
            className="text-emerald-400 hover:underline"
          >
            Magic link endpoint reference
          </Link>
          .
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
        <p>
          Error codes, their causes, and the HTTP status mapping are documented
          in the{" "}
          <Link
            href="/docs/endpoints/magic-links#errors"
            className="text-emerald-400 hover:underline"
          >
            Magic link endpoint reference
          </Link>
          .
        </p>
      </Section>
    </div>
  );
}
