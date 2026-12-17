import type { Metadata } from "next";
import {
  Callout,
  Code,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "Passkeys Client Integration — go-auth",
  description:
    "What the browser sends and receives during a WebAuthn ceremony, and the client code that performs it.",
};

export default function PasskeysClientIntegration() {
  return (
    <div>
      <PageHeader
        kicker="Guides · Passkeys"
        title="Client Integration"
        lede="What the browser sends and receives during a WebAuthn ceremony, and the client code that performs it."
      />

      <Section title="Response shapes">
        <KeyTable
          rows={[
            [
              "Registration 201",
              "{id, name, backup_eligible, backup_state, transports?, created_at} (handler/passkey.go:79-86; written 133-140). transports is omitted when empty.",
            ],
            [
              "List 200",
              '{"credentials":[...]} (handler/passkey.go:240-251).',
            ],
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
            [
              "Cache-Control",
              "no-store on every passkey handler response (handler/passkey.go:90,112,149,171,223,256).",
            ],
          ]}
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
          lang="json"
          code={`// POST /auth/passkeys/login/finish (cookie mode, session service present)
{ "user_id": "...", "email": "you@example.com", "session_id": "<session hash>" }

// X-Auth-Type: bearer
{ "user_id": "...", "email": "you@example.com", "token": "<raw session id>", "expires_at": "2026-12-02T10:00:00Z" }

// no session service wired
{ "user_id": "...", "email": "you@example.com" }`}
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
      </Section>

      <Section title="Browser integration">
        <p>
          The page stays a server component; the snippet below is the client
          code you ship alongside it. It uses the WebAuthn JSON conversion
          helpers and keeps a fallback path because they are not universal.
        </p>
        <Code
          lang="tsx"
          filename="passkey-client.ts"
          code={`// Default CSRF cookie/header names come from config (csrf_token).
function readCsrfCookie(): string {
  const match = document.cookie.match(/(?:^|; )csrf_token=([^;]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : "";
}

// parseCreationOptionsFromJSON / parseRequestOptionsFromJSON / toJSON
// are Baseline 2025, not supported everywhere.
const canUseJsonHelpers =
  typeof PublicKeyCredential !== "undefined" &&
  typeof PublicKeyCredential.parseCreationOptionsFromJSON === "function" &&
  typeof PublicKeyCredential.parseRequestOptionsFromJSON === "function" &&
  typeof PublicKeyCredential.prototype.toJSON === "function";

export async function registerPasskey(name: string): Promise<void> {
  const begin = await fetch("/auth/passkeys/register/begin", {
    method: "POST",
    credentials: "include",
    headers: { "X-CSRF-Token": readCsrfCookie() },
  });
  if (!begin.ok) throw new Error("begin failed: " + begin.status);
  const options = await begin.json();

  if (!canUseJsonHelpers) {
    throw new Error("convert base64url fields to ArrayBuffer manually");
  }

  const publicKey = PublicKeyCredential.parseCreationOptionsFromJSON(options);
  const credential = await navigator.credentials.create({ publicKey });
  if (!(credential instanceof PublicKeyCredential)) {
    throw new Error("registration cancelled");
  }

  const finish = await fetch(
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
  if (!finish.ok) throw new Error("finish failed: " + finish.status);
}

export async function loginWithPasskey(): Promise<void> {
  const begin = await fetch("/auth/passkeys/login/begin", {
    method: "POST",
    credentials: "include",
    headers: { "X-CSRF-Token": readCsrfCookie() },
  });
  if (!begin.ok) throw new Error("begin failed: " + begin.status);
  const options = await begin.json();

  if (!canUseJsonHelpers) {
    throw new Error("convert base64url fields to ArrayBuffer manually");
  }

  const publicKey = PublicKeyCredential.parseRequestOptionsFromJSON(options);
  const credential = await navigator.credentials.get({ publicKey });
  if (!(credential instanceof PublicKeyCredential)) {
    throw new Error("login cancelled");
  }

  const finish = await fetch("/auth/passkeys/login/finish", {
    method: "POST",
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      "X-CSRF-Token": readCsrfCookie(),
    },
    body: JSON.stringify(credential.toJSON()),
  });
  if (!finish.ok) throw new Error("finish failed: " + finish.status);
}`}
        />
        <Callout variant="note" title="Baseline 2025, newly available">
          <p>
            These JSON helpers are Baseline 2025 features, newly available
            (checked 2026-12-17). For older browsers, keep a fallback that
            converts base64url strings to and from ArrayBuffer for every binary
            field (challenge, user.id, credential ids, attestationObject,
            clientDataJSON, authenticatorData, signature) instead of assuming
            the helpers exist.
          </p>
          <p>
            <a
              href="https://developer.mozilla.org/en-US/docs/Web/API/PublicKeyCredential/parseCreationOptionsFromJSON_static"
              className="text-emerald-300 hover:underline"
            >
              https://developer.mozilla.org/en-US/docs/Web/API/PublicKeyCredential/parseCreationOptionsFromJSON_static
            </a>
          </p>
          <p>
            <a
              href="https://developer.mozilla.org/en-US/docs/Web/API/PublicKeyCredential/toJSON"
              className="text-emerald-300 hover:underline"
            >
              https://developer.mozilla.org/en-US/docs/Web/API/PublicKeyCredential/toJSON
            </a>
          </p>
        </Callout>
      </Section>
    </div>
  );
}
