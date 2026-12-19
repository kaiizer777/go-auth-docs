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

export default function PasskeyEndpointsPage() {
  return (
    <div>
      <PageHeader
        kicker="Endpoint reference"
        title="Passkey endpoints"
        lede="Registration, listing, deletion, and discoverable login routes for passkeys, with their CSRF rules, request bodies, response shapes, rate limits, and error mapping."
      />

      <Section title="Route summary">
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
      </Section>

      <Section title="CSRF & auth rules" id="csrf-auth-rules">
        <KeyTable
          rows={[
            [
              "Authed group",
              "RequireAuth + CSRF (handler/handler.go:618-686; wrapper 621-623).",
            ],
            [
              "Pre-auth group",
              "PreAuth CSRF on login begin and login finish (handler/handler.go:687-701).",
            ],
            [
              "Cache-Control",
              "no-store on every passkey handler response (handler/passkey.go:90,112,149,171,223,256).",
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
        <p>
          <Link
            href="/docs/endpoints/core#csrf-wire-error-contracts"
            className="text-emerald-400 hover:underline"
          >
            See CSRF &amp; wire error contracts in the core endpoint reference →
          </Link>
        </p>
      </Section>

      <Section title="POST /auth/passkeys/register/begin" id="register-begin">
        <p>
          Starts a registration ceremony for the authenticated user and returns{" "}
          <code className="text-zinc-200">protocol.CredentialCreation</code>{" "}
          (handler/passkey.go:107). Without a session it returns{" "}
          <code className="text-zinc-200">401 UNAUTHENTICATED</code> (:93), and
          the route consumes the per-IP and per-user{" "}
          <code className="text-zinc-200">passkey_register</code> limiters
          (:96-99). Credentials the user already registered are excluded from
          the options (passkey/service.go:96-106).
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="CredentialCreation" />
          <StatusBadge status={401} label="UNAUTHENTICATED" />
        </div>
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/passkeys/register/begin \\
  -b cookies.txt \\
  -H "X-CSRF-Token: $CSRF_TOKEN"`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const begin = await fetch("/auth/passkeys/register/begin", {
  method: "POST",
  credentials: "include",
  headers: { "X-CSRF-Token": readCsrfCookie() },
});
if (!begin.ok) throw new Error("begin failed: " + begin.status);
const options = await begin.json();`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/passkeys/register/finish" id="register-finish">
        <p>
          Completes registration and writes{" "}
          <code className="text-zinc-200">
            201 {"{id, name, backup_eligible, backup_state, transports?, created_at}"}
          </code>{" "}
          (handler/passkey.go:133-140; shape at :79-86), omitting{" "}
          <code className="text-zinc-200">transports</code> when empty. The body
          is capped at 64 KiB (:125-127), the{" "}
          <code className="text-zinc-200">?name=</code> query value is limited to
          128 characters (passkey/service.go:126-128), and an expired or
          mismatched challenge returns{" "}
          <code className="text-zinc-200">400 INVALID_TOKEN</code>{" "}
          (passkey/service.go:140,143).
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={201} label="Created" />
          <StatusBadge status={401} label="UNAUTHENTICATED" />
        </div>
        <JsonDrawer
          title="Request body (registration response)"
          data={{
            id: "<credential-id>",
            rawId: "<base64url>",
            type: "public-key",
            response: {
              clientDataJSON: "<base64url>",
              attestationObject: "<base64url>",
            },
          }}
        />
        <JsonDrawer
          title="POST /auth/passkeys/register/finish"
          status={201}
          statusLabel="Created"
          data={{
            id: "3f1c2a9e-5b7d-4c1a-9f2e-8d4b6a0c1e37",
            name: "MacBook Pro",
            backup_eligible: true,
            backup_state: true,
            transports: ["internal", "hybrid"],
            created_at: "2026-12-01T10:00:00Z",
          }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST "https://auth.example.com/auth/passkeys/register/finish?name=MacBook%20Pro" \\
  -b cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"id":"<credential-id>","rawId":"<base64url>","type":"public-key","response":{"clientDataJSON":"<base64url>","attestationObject":"<base64url>"}}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const finish = await fetch(
  "/auth/passkeys/register/finish?name=" + encodeURIComponent(name),
  {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": readCsrfCookie(),
    },
    body: JSON.stringify(credential.toJSON()),
  },
);
if (!finish.ok) throw new Error("finish failed: " + finish.status);`,
            },
          ]}
        />
      </Section>

      <Section title="GET /auth/passkeys" id="list-passkeys">
        <p>
          Lists the authenticated user&apos;s credentials as{" "}
          <code className="text-zinc-200">{'{"credentials":[...]}'}</code>{" "}
          (handler/passkey.go:240-251), guarded by the{" "}
          <code className="text-zinc-200">passkey_list</code> IP and user
          limiters (:229-232).
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="OK" />
          <StatusBadge status={401} label="UNAUTHENTICATED" />
        </div>
        <JsonDrawer
          title="List response"
          status={200}
          statusLabel="OK"
          data={{ credentials: "<array of credential objects>" }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl https://auth.example.com/auth/passkeys \\
  -b cookies.txt`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const res = await fetch("/auth/passkeys", {
  credentials: "include",
});
const { credentials } = await res.json();`,
            },
          ]}
        />
      </Section>

      <Section title="DELETE /auth/passkeys/{id}" id="delete-passkey">
        <p>
          Deletes the credential identified by the path UUID, parsed with{" "}
          <code className="text-zinc-200">uuid.Parse</code> as the stored
          credential row UUID rather than the raw WebAuthn credential ID
          (handler/passkey.go:268-272), and returns{" "}
          <code className="text-zinc-200">204</code> with no body (:277). The{" "}
          <code className="text-zinc-200">passkey_delete</code> IP and user
          limiters guard it (:262-265).
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={204} label="No Content" />
          <StatusBadge status={400} label="VALIDATION_ERROR" />
          <StatusBadge status={401} label="UNAUTHENTICATED" />
        </div>
        <JsonDrawer
          title="Delete response"
          status={204}
          statusLabel="No Content"
          data="No body"
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X DELETE https://auth.example.com/auth/passkeys/$CREDENTIAL_ID \\
  -b cookies.txt \\
  -H "X-CSRF-Token: $CSRF_TOKEN"`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `await fetch(\`/auth/passkeys/\${credentialId}\`, {
  method: "DELETE",
  credentials: "include",
  headers: { "X-CSRF-Token": csrfToken },
});`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/passkeys/login/begin" id="login-begin">
        <p>
          Starts a discoverable login ceremony and returns{" "}
          <code className="text-zinc-200">protocol.CredentialAssertion</code>{" "}
          (handler/passkey.go:166) under PreAuth CSRF and the shared login IP
          limiter (:150). The
          body may be empty: a non-empty body is strictly decoded (unknown
          fields and trailing data rejected, 1 MiB bound), and the{" "}
          <code className="text-zinc-200">email</code> field is accepted but
          ignored so account existence is not leaked (:148-167;
          passkey/service.go:195-207).
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="CredentialAssertion" />
        </div>
        <JsonDrawer
          title="Optional request body (email is ignored)"
          data={{ email: "you@example.com" }}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/passkeys/login/begin \\
  -b cookies.txt \\
  -H "X-CSRF-Token: $CSRF_TOKEN"`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const begin = await fetch("/auth/passkeys/login/begin", {
  method: "POST",
  credentials: "include",
  headers: { "X-CSRF-Token": readCsrfCookie() },
});
if (!begin.ok) throw new Error("begin failed: " + begin.status);
const options = await begin.json();`,
            },
          ]}
        />
      </Section>

      <Section title="POST /auth/passkeys/login/finish" id="login-finish">
        <p>
          Verifies the assertion and returns one of three{" "}
          <code className="text-zinc-200">200</code> shapes:{" "}
          <code className="text-zinc-200">
            {"{user_id, email, session_id}"}
          </code>{" "}
          with a session cookie (handler/passkey.go:208-212),{" "}
          <code className="text-zinc-200">X-Auth-Type: bearer</code> →{" "}
          <code className="text-zinc-200">
            {"{user_id, email, token, expires_at}"}
          </code>{" "}
          (:197-205), or the{" "}
          <code className="text-zinc-200">{"{user_id, email}"}</code> fallback
          when no session service is wired (:215-218). The body is capped at 64
          KiB (:175-177); rate-limit rejections here return{" "}
          <code className="text-zinc-200">429</code> via{" "}
          <code className="text-zinc-200">autherr.WriteJSON</code> with no{" "}
          <code className="text-zinc-200">Retry-After</code> header (:328-330).
        </p>
        <div className="flex flex-wrap gap-2">
          <StatusBadge status={200} label="Cookie / Bearer / No session" />
        </div>
        <JsonDrawer
          title="Request body (assertion response)"
          data={{
            id: "<credential-id>",
            rawId: "<base64url>",
            type: "public-key",
            response: {
              clientDataJSON: "<base64url>",
              authenticatorData: "<base64url>",
              signature: "<base64url>",
              userHandle: "<base64url>",
            },
          }}
        />
        <Code
          lang="json"
          code={`// POST /auth/passkeys/login/finish (cookie mode, session service present)
{ "user_id": "...", "email": "you@example.com", "session_id": "<session hash>" }

// X-Auth-Type: bearer
{ "user_id": "...", "email": "you@example.com", "token": "<raw session id>", "expires_at": "2026-12-02T10:00:00Z" }

// no session service wired
{ "user_id": "...", "email": "you@example.com" }`}
        />
        <Code
          syncKey="endpoint-client"
          tabs={[
            {
              label: "curl",
              lang: "bash",
              code: `curl -X POST https://auth.example.com/auth/passkeys/login/finish \\
  -b cookies.txt -c cookies.txt \\
  -H "Content-Type: application/json" \\
  -H "X-CSRF-Token: $CSRF_TOKEN" \\
  -d '{"id":"<credential-id>","rawId":"<base64url>","type":"public-key","response":{"clientDataJSON":"<base64url>","authenticatorData":"<base64url>","signature":"<base64url>","userHandle":"<base64url>"}}'`,
            },
            {
              label: "React",
              lang: "tsx",
              code: `const finish = await fetch("/auth/passkeys/login/finish", {
  method: "POST",
  credentials: "include",
  headers: {
    "Content-Type": "application/json",
    "X-CSRF-Token": readCsrfCookie(),
  },
  body: JSON.stringify(credential.toJSON()),
});
if (!finish.ok) throw new Error("finish failed: " + finish.status);`,
            },
          ]}
        />
      </Section>

      <Section title="Response shapes">
        <KeyTable
          rows={[
            [
              "Registration 201",
              "{id, name, backup_eligible, backup_state, transports?, created_at} (handler/passkey.go:79-86; written 133-140). transports is omitted when empty.",
            ],
            ["List 200", '{"credentials":[...]} (handler/passkey.go:240-251).'],
            ["Delete 204", "No body (handler/passkey.go:277)."],
            [
              "Login 200, cookie mode",
              "{user_id, email, session_id} and sets the session cookie (handler/passkey.go:208-212).",
            ],
            [
              "Login 200, bearer mode",
              'X-Auth-Type: bearer → {user_id, email, token, expires_at} (handler/passkey.go:197-205).',
            ],
            [
              "Login 200, no session service",
              "Fallback {user_id, email} (handler/passkey.go:215-218).",
            ],
            [
              "Begin 200",
              "Registration returns protocol.CredentialCreation (handler/passkey.go:107); login returns protocol.CredentialAssertion (166).",
            ],
          ]}
        />
      </Section>

      <Section title="Input handling">
        <KeyTable
          rows={[
            [
              "Registration-finish body",
              "Capped at 64 KiB with http.MaxBytesReader before parsing (handler/passkey.go:125-127).",
            ],
            [
              "Login-finish body",
              "Capped at 64 KiB with http.MaxBytesReader (handler/passkey.go:175-177).",
            ],
            [
              "Login-begin body",
              "May be empty. A non-empty body is strictly decoded by the shared decodeJSON (unknown fields and trailing data rejected, 1 MiB bound); the email field is accepted and ignored (handler/passkey.go:148-167; passkey/service.go:195-207).",
            ],
            [
              "Passkey name",
              "Query parameter ?name=, limited to 128 characters (passkey/service.go:126-128).",
            ],
            [
              "DELETE /auth/passkeys/{id}",
              "The path value is parsed with uuid.Parse as the stored credential row UUID, not the raw WebAuthn credential ID (handler/passkey.go:268-272).",
            ],
          ]}
        />
        <p>
          User and credential row identifiers use{" "}
          <code className="text-zinc-200">github.com/google/uuid</code>{" "}
          <code className="text-zinc-200">uuid.UUID</code> (v1.6.0,
          intentionally retained as the v1 identifier type);{" "}
          <code className="text-zinc-200">uuid.Nil</code> is the unset sentinel.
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
        <p>Configure the registration tiers through:</p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="text-zinc-200">goauth.WithRateLimiters(ratelimit.RateLimiters&#123;PasskeyRegister, PasskeyRegisterIP&#125;)</code>
          </li>
          <li>
            <code className="text-zinc-200">handler.WithRateLimiters(ratelimit.RateLimiters&#123;PasskeyRegister, PasskeyRegisterIP&#125;)</code>{" "}
            (handler/handler.go:196)
          </li>
          <li>
            A standalone <code className="text-zinc-200">NewPasskeyHandler</code> accepts{" "}
            <code className="text-zinc-200">WithPasskeyHandlerRateLimiters(ratelimit.RateLimiters) PasskeyOption</code>{" "}
            (handler/passkey.go:35).
          </li>
          <li>
            Login begin and finish reuse the shared{" "}
            <code className="text-zinc-200">LoginIP</code> limiter tier.
          </li>
        </ul>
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

      <p>
        Related guide:{" "}
        <Link
          href="/docs/passkeys"
          className="text-emerald-400 hover:underline"
        >
          Passkeys overview &amp; flow
        </Link>
      </p>
    </div>
  );
}
