import type { Metadata } from "next";
import Link from "next/link";
import {
  Callout,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "Passkeys / WebAuthn — go-auth",
  description:
    "WebAuthn passkey registration and discoverable login, single-use challenges, clone detection, credential management, and per-step rate limits.",
};

export default function Passkeys() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="Overview & Flow"
        lede="Passwordless WebAuthn registration and discoverable login: ceremonies, routes, rate limits, and emitted events."
      />

      <Section title="Ceremony mechanics">
        <KeyTable
          rows={[
            [
              "Challenge storage",
              "Each ceremony persists a db.WebAuthnChallenge with the configured ChallengeTTL and is consumed once (passkey/service.go:326-347; consume at 133-138 and 218-223).",
            ],
            [
              "Registration exclusions",
              "Credentials the user already registered are excluded from the creation options (passkey/service.go:96-106).",
            ],
            [
              "Discoverable login",
              "The email is ignored so account existence is not leaked (passkey/service.go:193-207).",
            ],
            [
              "Sign count",
              "The stored count is updated when the authenticator count advances (passkey/service.go:283-287).",
            ],
            [
              "Clone detection",
              "A clone warning updates the count with the warning flag, emits passkey.clone_detected, calls OnPasskeyCloneDetected, and returns INVALID_CREDENTIALS (passkey/service.go:269-291).",
            ],
            [
              "Store contract",
              "db.PasskeyStore (Users(), WebAuthn()) is the passkey service bundle (db/store.go:381-383); db.Store.WebAuthn() exposes db.WebAuthnStore on the full composition (db/store.go:400).",
            ],
            [
              "Models",
              "db.WebAuthnCredential (db/models.go:362-377) and db.WebAuthnChallenge (db/models.go:380-388).",
            ],
            [
              "Tables",
              "webauthn_credentials / webauthn_challenges (db/gorm/models.go:482,496).",
            ],
            [
              "Migration",
              "000017_create_webauthn (up and down, plus the MySQL variants).",
            ],
          ]}
        />
      </Section>

      <Section title="Setup & Wiring">
        <p>
          Go service surface, WebAuthn configuration, handler mounting, and the
          root wiring that assembles the passkey service and its rate limiters.
        </p>
        <p>
          <Link
            href="/docs/passkeys/setup-wiring"
            className="text-emerald-400 hover:underline"
          >
            Read the Setup &amp; Wiring guide →
          </Link>
        </p>
      </Section>

      <Section title="Client Integration">
        <p>
          What the browser sends and receives during each ceremony, plus the
          client code that drives registration and login with CSRF headers.
        </p>
        <p>
          <Link
            href="/docs/passkeys/client-integration"
            className="text-emerald-400 hover:underline"
          >
            Read the Client Integration guide →
          </Link>
        </p>
      </Section>

      <Section title="Endpoints">
        <p>
          Route table, CSRF rules, request and response shapes, and per-route
          snippets live in the{" "}
          <Link
            href="/docs/endpoints/passkeys#route-summary"
            className="text-emerald-400 hover:underline"
          >
            Passkey endpoint reference
          </Link>
          .
        </p>
      </Section>

      <Section title="Rate limits">
        <p>
          Per-step limiter keys and the Retry-After behavior are documented in
          the{" "}
          <Link
            href="/docs/endpoints/passkeys#rate-limits"
            className="text-emerald-400 hover:underline"
          >
            Passkey endpoint reference
          </Link>
          .
        </p>
      </Section>

      <Section title="Audit and hooks">
        <KeyTable
          rows={[
            [
              "passkey.registered",
              "Credential created (passkey/service.go:186)",
            ],
            [
              "passkey.clone_detected",
              "Authenticator clone warning (passkey/service.go:277)",
            ],
            ["passkey.login", "Assertion verified (passkey/service.go:288)"],
            [
              "passkey.deleted",
              "Credential deleted (passkey/service.go:319)",
            ],
          ]}
        />
        <p>
          Audit records carry only IP and user agent, with no metadata
          (passkey/service.go:349-368).
        </p>
        <KeyTable
          rows={[
            [
              "OnPasskeyRegistered",
              "hooks.Hooks field (hooks/hooks.go:47-50); fired at passkey/service.go:188.",
            ],
            [
              "OnPasskeyCloneDetected",
              "hooks.Hooks field; fired at passkey/service.go:279.",
            ],
            [
              "OnPasskeyLogin",
              "hooks.Hooks field; fired at passkey/service.go:290.",
            ],
            [
              "OnPasskeyDeleted",
              "hooks.Hooks field; fired at passkey/service.go:321.",
            ],
          ]}
        />
        <Callout variant="note" title="Hooks are Hooks fields, not Dispatcher methods">
          <p>
            hooks.Dispatcher has 17 On* methods (hooks/dispatcher.go:139-272)
            and none of them is a passkey hook. OnPasskeyRegistered(...) and
            the other three passkey callbacks are hooks.Hooks fields, invoked
            through Dispatch
            (passkey/service.go:389). They fire only when hookCfg is non-nil and
            the callback is non-nil (passkey/service.go:187-189,278-280,289-291,320-322).
          </p>
        </Callout>
      </Section>

      <Callout variant="info" title="Error reference">
        <p>
          Every code this guide can return, with its HTTP status, is catalogued
          in{" "}
          <Link href="/docs/error-reference#passkeys-webauthn">Error Reference → Passkeys / WebAuthn</Link>.
        </p>
      </Callout>
    </div>
  );
}
