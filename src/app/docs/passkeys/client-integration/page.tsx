import type { Metadata } from "next";
import Link from "next/link";
import {
  Callout,
  Code,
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
        <p>
          The per-route response bodies are documented in the{" "}
          <Link
            href="/docs/endpoints/passkeys#response-shapes"
            className="text-emerald-400 hover:underline"
          >
            Passkey endpoint reference
          </Link>
          .
        </p>
      </Section>

      <Section title="Input handling">
        <p>
          Body caps, strict decoding, and path parameter parsing are documented
          in the{" "}
          <Link
            href="/docs/endpoints/passkeys#input-handling"
            className="text-emerald-400 hover:underline"
          >
            Passkey endpoint reference
          </Link>
          .
        </p>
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
