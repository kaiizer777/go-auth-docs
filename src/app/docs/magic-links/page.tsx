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
  title: "Magic links — go-auth",
  description:
    "Passwordless email magic links: single-use hashed tokens, anti-enumeration initiation, mailbox proof, TOTP handoff, rate limits, and the full 0.6.0 API surface.",
};

export default function MagicLinks() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="Magic links"
        lede="Passwordless sign-in by email in go-auth 0.6.0: single-use hashed tokens, anti-enumeration initiation, mailbox proof, TOTP handoff, and separate email and IP rate limits."
      />

      <Section title="Anti-enumeration">
        <p>
          Magic link initiation never reveals whether an address has an
          account. An unknown address performs the same token-generation work
          as a known one and returns nil (magiclink/service.go:101-109).
        </p>
        <p>
          A dispatch failure is treated the same way: it logs only a safe code
          and error type, deletes the unusable token, and returns nil so the
          caller still sees success (magiclink/service.go:135-152). The handler
          always answers with the same generic 200 message
          (handler/magic_link.go:107-109). Mailbox proof failures also collapse
          into one answer.
        </p>
        <Callout variant="security" title="Keep the generic response">
          <p>
            Do not branch the initiate response on user existence, store
            errors, or email delivery. The equal-work and equal-answer rules
            are what prevent account discovery; the token in the email is the
            only signal.
          </p>
        </Callout>
      </Section>

      <Section title="Token lifecycle">
        <KeyTable
          rows={[
            [
              "Mint",
              "crypto.GenerateToken produces an opaque token (magiclink/service.go:111-114); only its hash is stored as TokenHash (121) in db.MagicLinkToken.",
            ],
            [
              "Expiry",
              "ExpiresAt is now + MagicLink.TokenTTL (122); the TTL is capped at 60m by config validation.",
            ],
            [
              "Single use",
              "Verify consumes by hash (ConsumeByHash, 177). Invalid, expired, and replayed tokens all collapse into one MAGIC_LINK_TOKEN_INVALID answer (178-186).",
            ],
            [
              "Address changed",
              "A token minted for an address the account no longer owns is spent but never authenticates (199-202).",
            ],
            [
              "Mailbox proof",
              "completeMailboxProof (289-345): GetByIDExclusive under lock (296), recheck the normalized address (302-304), early return if already verified (307-310), SetEmailVerified (311), promote the claim with Claim(..., true) (316), IncrementCredentialVersion (319), purge unverified links (322), then delete magic-link tokens (325), verification tokens (328), and sessions (331).",
            ],
          ]}
        />
        <Callout variant="warning" title="Proof rotates credentials">
          <p>
            Redeeming a link for an unverified mailbox rotates the credential
            version and deletes existing sessions. That is deliberate: the
            proof promotes the account and revokes anything minted before the
            mailbox was trusted.
          </p>
        </Callout>
      </Section>
    </div>
  );
}
