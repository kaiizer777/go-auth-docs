import type { Metadata } from "next";
import Link from "next/link";
import {
  Callout,
  EndpointTable,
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
              "db.Store.WebAuthn() db.WebAuthnStore (db/store.go:346).",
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
        <EndpointTable
          rows={[
            [
              "POST",
              "/auth/passkeys/register/begin",
              "Authed: RequireAuth + CSRF (handler/handler.go:677-678)",
            ],
            [
              "POST",
              "/auth/passkeys/register/finish?name=",
              "Authed: RequireAuth + CSRF (handler/handler.go:679-680)",
            ],
            [
              "GET",
              "/auth/passkeys",
              "Authed: RequireAuth + CSRF (handler/handler.go:681-682)",
            ],
            [
              "DELETE",
              "/auth/passkeys/{id}",
              "Authed: RequireAuth + CSRF (handler/handler.go:683-684)",
            ],
            [
              "POST",
              "/auth/passkeys/login/begin",
              "Pre-auth CSRF (handler/handler.go:697-698)",
            ],
            [
              "POST",
              "/auth/passkeys/login/finish",
              "Pre-auth CSRF (handler/handler.go:699-700)",
            ],
          ]}
        />
        <p>
          The authed group is nested inside the session-handler check, with{" "}
          <code className="font-mono text-[13px] text-zinc-200">sessionWrap</code>{" "}
          ={" "}
          <code className="font-mono text-[13px] text-zinc-200">
            RequireAuth(csrfMw(...))
          </code>{" "}
          (handler/handler.go:618-686; wrapper 621-623). The pre-auth group
          mounts whenever the passkey service is non-nil
          (handler/handler.go:687-701).
        </p>
      </Section>

      <Section title="Rate limits">
        <KeyTable
          rows={[
            [
              "passkey_register_ip:",
              "Register begin, IP tier (handler/passkey.go:96-99)",
            ],
            ["passkey_register_user:", "Register begin, user tier"],
            [
              "passkey_register_finish_ip:",
              "Register finish, IP tier (handler/passkey.go:118-121)",
            ],
            ["passkey_register_finish_user:", "Register finish, user tier"],
            ["passkey_list_ip:", "List, IP tier (handler/passkey.go:229-232)"],
            ["passkey_list_user:", "List, user tier"],
            [
              "passkey_delete_ip:",
              "Delete, IP tier (handler/passkey.go:262-265)",
            ],
            ["passkey_delete_user:", "Delete, user tier"],
            [
              "passkey_login_begin_ip:",
              "Login begin, shared login IP limiter (handler/passkey.go:150)",
            ],
            [
              "passkey_login_finish_ip:",
              "Login finish, shared login IP limiter (handler/passkey.go:172)",
            ],
          ]}
        />
        <Callout variant="note" title="Retry-After only on the authed steps">
          <p>
            Register, list, and delete return 429 with a{" "}
            <code className="font-mono text-[12px]">Retry-After</code> header via
            ratelimit.WriteRateLimitError (handler/passkey.go:294-311). The
            login begin/finish steps return 429 RATE_LIMIT_EXCEEDED via
            autherr.WriteJSON with no Retry-After header
            (handler/passkey.go:328-330).
          </p>
          <p>
            Each step uses its own key prefix, so completing one step does not
            consume the next step&apos;s quota (CHANGELOG.md:130).
          </p>
        </Callout>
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

      <Section title="Errors">
        <KeyTable
          rows={[
            [
              "400 VALIDATION_ERROR",
              "Malformed ceremony response, name longer than 128 characters, or bad credential id (passkey/service.go:127,131,216,314; handler/passkey.go:268-272).",
            ],
            [
              "401 UNAUTHENTICATED",
              "No session on an authed route (handler/passkey.go:93,115,226,259).",
            ],
            [
              "401 INVALID_CREDENTIALS",
              "Failed verification, unknown user on login, or clone detected (passkey/service.go:160,255,267,281).",
            ],
            [
              "400 INVALID_TOKEN",
              "Expired or mismatched challenge (passkey/service.go:140,143,225).",
            ],
            [
              "429 RATE_LIMIT_EXCEEDED",
              "Limiter exceeded (handler/passkey.go:329).",
            ],
          ]}
        />
        <p>HTTP status mapping: autherr/errors.go:123-137.</p>
      </Section>
    </div>
  );
}
