import type { Metadata } from "next";
import Link from "next/link";
import {
  Callout,
  Code,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "Key Management & Rotation — go-auth",
  description:
    "Versioned AEAD keyrings, SecretSealer and TokenSealer domain separation, TOTP legacy composition, and resumable RewrapSecrets rotation.",
};

export default function KeyManagement() {
  return (
    <div>
      <PageHeader
        kicker="Cryptography & Rotation"
        title="Key Management"
        lede="Multi-key AES-256-GCM keyrings, length-prefixed AAD domain separation, and zero-downtime TOTP secret rewrapping."
      />

      <Section title="Keyring Format & Parsing">
        <p>
          <code>crypto.ParseKeyring(spec)</code> parses a comma-separated list
          of <code>kid:base64key</code> entries. The first entry is the active
          encryption key returned by <code>ActiveKeyID()</code>; every entry in
          the ring remains available for decryption.
        </p>
        <KeyTable
          rows={[
            [
              "Keyring spec",
              "kid:base64key[,kid:base64key...] using strict padded standard base64 for 32-byte (256-bit) keys.",
            ],
            [
              "kid format",
              "Must match ^[A-Za-z0-9._-]{1,32}$.",
            ],
            [
              "Errors",
              "ErrKeyringMissing when empty; ErrKeyringMalformed on invalid syntax, key length, or duplicate kid.",
            ],
            [
              "Log redaction",
              "Keyring implements String(), GoString(), and Format() to redact raw key material from logs and panics.",
            ],
          ]}
        />
        <Code
          lang="go"
          filename="keyring.go"
          code={`ring, err := crypto.ParseKeyring(os.Getenv("GOAUTH_TOTP_KEYRING"))
if err != nil {
    return fmt.Errorf("parse keyring: %w", err)
}
// First entry in the spec is used for all new Seal calls.
activeKID := ring.ActiveKeyID()`}
        />
      </Section>

      <Section title="Envelope Format & AAD Domain Separation">
        <p>
          Sealed blobs are JSON-encoded <code>storedEnvelope</code> payloads
          bound to a length-prefixed Additional Authenticated Data (AAD)
          transcript: <code>label || len(kid) || kid || len(component) || component...</code>{" "}
          with 4-byte big-endian lengths. This prevents cross-purpose or
          cross-subject ciphertext substitution.
        </p>
        <KeyTable
          rows={[
            ["v", "Envelope version integer (1)."],
            ["alg", 'AEAD algorithm identifier ("A256GCM").'],
            ["kid", "Key ID selected from the keyring to seal this payload."],
            ["n", "Unpadded base64url-encoded 96-bit nonce."],
            ["ct", "Unpadded base64url-encoded ciphertext + authentication tag."],
          ]}
        />
        <JsonDrawer
          title="storedEnvelope JSON shape"
          defaultOpen
          data={{
            v: 1,
            alg: "A256GCM",
            kid: "k-2026-01",
            n: "<base64url-unpadded-nonce>",
            ct: "<base64url-unpadded-ciphertext>",
          }}
        />
      </Section>

      <Section title="SecretSealer vs TokenSealer">
        <p>
          <code>go-auth</code> separates TOTP secret encryption and OAuth token
          encryption into dedicated sealers with distinct AAD labels and size
          bounds.
        </p>
        <KeyTable
          rows={[
            [
              "crypto.NewSecretSealer(ring)",
              'Domain label "goauth.totp.secret/v1"; bounds: maxPlaintext=1024, maxEnvelope=4096, maxBlob=64<<10.',
            ],
            [
              "SecretSealer methods",
              "Seal(subject, field, plaintext), Open(subject, field, blob), EnvelopeKeyID(blob), ActiveKeyID().",
            ],
            [
              "Envelope format only",
              "SecretSealer.Open accepts envelope format only; a non-envelope blob fails authentication for every owner. Stored secrets must be envelopes, and affected TOTP users must re-enrol.",
            ],
            [
              "crypto.NewTokenSealer(ring)",
              'Domain label "goauth.oauth.token/v1"; bounds: maxPlaintext=4096, maxEnvelope=8192.',
            ],
            [
              "TokenSealer methods",
              "SealAccessToken(providerID, accountID, plaintext), OpenAccessToken(...), SealRefreshToken(...), OpenRefreshToken(...).",
            ],
            [
              "RefreshTokenFingerprint",
              'Key-independent SHA-256 digest domain-separated with "goauth.oauth.refresh-fingerprint/v1" for lookup without decryption.',
            ],
          ]}
        />
        <Code
          lang="go"
          filename="sealers.go"
          code={`secretSealer := crypto.NewSecretSealer(ring)
blob, err := secretSealer.Seal(userID.String(), "encrypted_secret", rawSecret)
if err != nil {
    return err
}

tokenSealer := crypto.NewTokenSealer(ring)
encAccess, err := tokenSealer.SealAccessToken("google", providerAccountID, accessToken)
if err != nil {
    return err
}
fp, err := tokenSealer.RefreshTokenFingerprint(refreshToken)
if err != nil {
    return err
}`}
        />
      </Section>

      <Section title="TOTP Crypto Composition & Key Rotation">
        <p>
          <code>totp.NewCrypto(cfg)</code> composes <code>TOTP.Keyring</code>{" "}
          followed by <code>TOTP.EncryptionKey</code> registered under the
          reserved key ID <code>&quot;legacy&quot;</code> (using{" "}
          <code>secretKeyField = &quot;encrypted_secret&quot;</code>).{" "}
          <code>
            totp.NewServiceWithStore(store, cfg.TOTP, hashParams, limiter, logger)
          </code>{" "}
          returns <code>(totp.Service, error)</code> and fails fast on a{" "}
          <code>nil</code> store or invalid <code>TOTPConfig</code>;{" "}
          <code>hashParams</code> is the Argon2id parameter set (
          <code>crypto.HashParams</code>) used for backup-code hashing. When using
          an external store without <code>DatabaseURL</code>, validate config
          with <code>cfg.ValidateForExternalStore()</code>.
        </p>
        <Callout variant="warning" title='Reserved "legacy" kid & fleet-first rollout'>
          <p>
            Including <code>&quot;legacy&quot;</code> as a key ID inside{" "}
            <code>TOTP.Keyring</code> fails initialization with{" "}
            <code>autherr.ErrTOTPKeyringInvalid</code>. When rotating keys,
            deploy the new keyring with the new active key prepended across the
            entire fleet <strong>before</strong> running{" "}
            <code>totp.RewrapSecrets</code> so every node can decrypt newly
            rewrapped rows.
          </p>
        </Callout>
        <p>
          <code>totp.RewrapSecrets(ctx, store, cfg, logger)</code> accepts a{" "}
          <code>totp.RewrapStore</code> (such as <code>db.TOTPRewrapStore</code>
          ) and performs an explicit, resumable, and idempotent sweep in
          200-row keyset pages using <code>ListSecretsForRewrap</code> and{" "}
          <code>UpdateSecretForRewrap</code> with per-row compare-and-swap (
          <code>WHERE id = ? AND encrypted_secret = ?</code>). Migration{" "}
          <code>000013</code> adds the <code>secret_kid</code> hint column to
          target rows still encrypted under older keys.
        </p>
        <Code
          lang="go"
          filename="rewrap_totp.go"
          code={`rewritten, err := totp.RewrapSecrets(ctx, rewrapStore, cfg.TOTP, logger)
if err != nil {
    // Aborts on the first unopenable/corrupt row and returns the count rewritten so far.
    logger.Error("totp rewrap aborted", "rewritten", rewritten, "err", err)
    return err
}
logger.Info("totp rewrap complete", "rewritten", rewritten)`}
        />
        <Callout variant="security" title="Corrupt rows abort the sweep">
          <p>
            If <code>RewrapSecrets</code> encounters a row that cannot be opened
            with any key in the ring (or fails CAS concurrently), it aborts
            immediately and returns <code>(rewrittenCount, err)</code> rather
            than skipping corrupt ciphertext.
          </p>
        </Callout>
        <p>
          See{" "}
          <Link href="/docs/totp" className="text-emerald-300 hover:underline">
            TOTP MFA
          </Link>
          ,{" "}
          <Link
            href="/docs/api-reference/identity"
            className="text-emerald-300 hover:underline"
          >
            identity API reference
          </Link>
          , and{" "}
          <Link href="/docs/oauth" className="text-emerald-300 hover:underline">
            OAuth
          </Link>{" "}
          for how encrypted secrets and tokens integrate with those flows.
        </p>
      </Section>
    </div>
  );
}
