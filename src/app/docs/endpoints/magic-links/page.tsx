import Link from "next/link";
import {
  Callout,
  Code,
  EndpointTable,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
  StatusBadge,
} from "@/components";

export default function MagicLinkEndpointsPage() {
  return (
    <div>
      <PageHeader
        kicker="Endpoint reference"
        title="Magic link endpoints"
        lede="Initiation, token-free landing, and verification routes for magic links, with their CSRF rules, request bodies, response shapes, TOTP handoff, rate limits, and error mapping."
      />

      <Section title="Route summary">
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
      </Section>

      <Section title="CSRF & auth rules" id="csrf-auth-rules">
        <KeyTable
          rows={[
            [
              "Pre-auth CSRF",
              "Both POSTs (/auth/magic-link and /auth/magic-link/verify) use the Double Submit cookie + X-CSRF-Token header (handler/handler.go:612,615).",
            ],
            [
              "Landing GET",
              "GET /auth/magic-link/verify is registered raw, without CSRF (handler/handler.go:613-614; handler/auth.go:1002).",
            ],
            [
              "Strict body",
              "Both POST bodies are decoded by the shared decodeJSON, which rejects unknown fields and trailing data.",
            ],
            [
              "Cache-Control",
              "POST /auth/magic-link/verify responses are no-store, private (handler/magic_link.go:114).",
            ],
          ]}
        />
        <p>
          <Link
            href="/docs/endpoints/core#csrf-wire-error-contracts"
            className="text-emerald-400 hover:underline"
          >
            See CSRF &amp; wire error contracts in the core endpoint reference →
          </Link>
        </p>
      </Section>

      <Section title="POST /auth/magic-link" id="initiate">
        <p>
          Starts a passwordless sign-in. The body is strict JSON{" "}
          <code className="text-zinc-200">{'{"email"}'}</code>, and the answer is
          always the same generic 200 whether or not the address has an account
          (handler/magic_link.go:81-110). The IP limiter runs before the email
          limiter, and a disabled feature returns{" "}
          <code className="text-zinc-200">400 MAGIC_LINK_NOT_ENABLED</code>.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="Generic message" />
          <StatusBadge status={400} label="MAGIC_LINK_NOT_ENABLED" />
          <StatusBadge status={429} label="RATE_LIMIT_EXCEEDED" />
        </div>
        <JsonDrawer
          title="POST /auth/magic-link"
          status={200}
          statusLabel="OK"
          data={{
            message:
              "If an account exists for that email, a magic link has been sent.",
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/magic-link \\
  -b cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"email":"you@example.com"}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/magic-link", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": readCsrfCookie(),
  },
  body: JSON.stringify({ email }),
});
const { message } = await res.json();`,
            },
          ]}
        />
      </Section>

      <Section title="GET /auth/magic-link/verify" id="verify-landing">
        <p>
          Serves the token-free landing shell. The route is registered raw
          without CSRF (handler/handler.go:613-614; handler/auth.go:1002), and
          the token arrives only in the URL fragment, which is never sent to
          the server. The bundled{" "}
          <code className="text-zinc-200">/auth/email-link.js</code> (served at
          handler/handler.go:593-596) reads the fragment in the browser and
          performs the exchange.
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="Landing shell" />
        </div>
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `# The token rides in the fragment (#token=...), which curl never sends.
curl -i https://auth.example.com/auth/magic-link/verify`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `// The shell loads /auth/email-link.js, which reads the fragment.
// To run the exchange yourself:
const token = new URLSearchParams(window.location.hash.slice(1)).get(
  "token",
);
if (!token) throw new Error("missing token in URL fragment");`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/magic-link/verify" id="verify">
        <p>
          Consumes the token once and answers with a cookie session or a TOTP
          challenge (handler/magic_link.go:113-158; magiclink/service.go:217-240).
          The body is strict JSON{" "}
          <code className="text-zinc-200">{'{"token"}'}</code>: decodeJSON
          rejects unknown fields and trailing data. Every response carries{" "}
          <code className="text-zinc-200">Cache-Control: no-store, private</code>{" "}
          (handler/magic_link.go:114).
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="Cookie session / TOTP handoff" />
          <StatusBadge status={400} label="MAGIC_LINK_TOKEN_INVALID" />
          <StatusBadge status={429} label="RATE_LIMIT_EXCEEDED" />
        </div>
        <JsonDrawer
          title="Request body"
          data={{ token: "<from the URL fragment>" }}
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
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/magic-link/verify \\
  -b cookies.txt -c cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"token":"'"$MAGIC_TOKEN"'"}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/magic-link/verify", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": readCsrfCookie(),
  },
  body: JSON.stringify({ token }),
});
const data = await res.json();
if (data.two_factor_required) {
  // Continue with /auth/totp/verify using data.challenge_token
}`,
            },
          ]}
        />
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
          window (config/config.go:347-350). The verify route reuses the IP
          limiter with its own{" "}
          <code className="font-mono text-[13px] text-zinc-200">magiclink_verify_ip:</code>{" "}
          key, so its budget is counted separately from initiation.
        </p>
        <p>Configure the tiers through:</p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">WithRateLimiters(ratelimit.RateLimiters&#123;MagicLink, MagicLinkIP&#125;)</code>{" "}
            on <code className="font-mono text-[13px] text-zinc-200">goauth</code>{" "}
            (root) or <code className="font-mono text-[13px] text-zinc-200">handler</code>.
          </li>
          <li>
            A standalone{" "}
            <code className="font-mono text-[13px] text-zinc-200">NewMagicLinkHandler</code>{" "}
            accepts{" "}
            <code className="font-mono text-[13px] text-zinc-200">WithMagicLinkHandlerRateLimiters(ratelimit.RateLimiters)</code>{" "}
            (handler/magic_link.go:39).
          </li>
          <li>
            Nil fields keep the library default at the root layer and leave the
            route unthrottled at the standalone handler layer.
          </li>
        </ul>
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

      <p>
        Related guide:{" "}
        <Link href="/docs/magic-links" className="text-emerald-400 hover:underline">
          Magic links overview &amp; flow
        </Link>
      </p>
    </div>
  );
}
