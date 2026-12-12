import { Callout, KeyTable, PageHeader, Section } from "@/components";

export default function Changelog() {
  return (
    <div>
      <PageHeader
        kicker="Changelog"
        title="Changelog"
        lede="Release notes and migration guidance for GO-Auth. v0.5.0 removes the compatibility shims kept for older releases, tightens fail-closed defaults, and adds a resend-verification endpoint."
      />
      <Section title="v0.5.0">
        <p>
          v0.5.0 is a breaking release. Eight behaviour changes need code or
          configuration migration before you bump the module pin: the
          removed MongoDB and email compatibility shims, unified unverified
          login errors, <code>TrustedProxies</code> catch-all rejection,
          legacy TOTP secret rejection, Argon2id caps validated at startup,
          fail-closed TOTP throttling, generic dispatch success at the HTTP
          layer with <code>error</code> returns to callers, and the new
          resend-verification endpoints.
        </p>
        <Callout variant="warning" title="Read the breaking changes first">
          <p>
            Do not bump to v0.5.0 until you have worked through the{" "}
            <a
              href="#breaking-changes"
              className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
            >
              breaking changes
            </a>{" "}
            below and the{" "}
            <a
              href="#upgrading-from-v0-4-0"
              className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60"
            >
              upgrade checklist
            </a>
            . Several changes fail closed at startup or login instead of
            warning.
          </p>
        </Callout>
      </Section>
      <Section title="Breaking changes">
        <p>
          Each topic below names the removed or changed surface, shows the
          old shape and the v0.5.0 replacement, and states what fails if you
          skip the migration.
        </p>
      </Section>
      <Section title="Added">
        <p>
          v0.5.0 adds one endpoint: resend verification.{" "}
          <code>POST /auth/verify/resend</code> (alias{" "}
          <code>POST /api/auth/verify-email/resend</code>) rotates the
          verification token and always answers with the same generic
          success message, so it leaks nothing about whether an account
          exists or is already verified.
        </p>
      </Section>
      <Section title="Fixed">
        <p>
          The fixed items are grouped into four themes: duplicate
          classification by structured driver codes, MongoDB exclusive-read
          fencing, OAuth state replay resistance, and login rate-limit
          bucket resets.
        </p>
      </Section>
      <Section title="Upgrading from v0.4.0">
        <KeyTable
          rows={[
            [
              "1. Bump the pins",
              "go get github.com/kaiizer777/go-auth@v0.5.0 plus the db/gorm or db/mongo submodule at @v0.5.0.",
            ],
            [
              "2. Replace MongoDB config",
              "DatabaseTypeMongoDB and MongoDBConfig replace the removed compat shims; see Breaking changes topic 1.",
            ],
            [
              "3. Move email hooks",
              "Assign simple (ctx, recipient, token) funcs to cfg.EmailHooks; the facade adapts them internally.",
            ],
            [
              "4. Audit TrustedProxies",
              "Remove catch-all entries (0.0.0.0/0, ::/0, ::ffff:0.0.0.0/96); Config.Validate rejects them at startup.",
            ],
            [
              "5. Re-enrol legacy TOTP users",
              "Non-envelope TOTP secrets no longer verify; affected users must re-enrol.",
            ],
            [
              "6. Check Argon2id and TOTP limits",
              "Values above the new caps are rejected at startup; a nil TOTP limiter now builds a throttled limiter.",
            ],
            [
              "7. Handle dispatcher errors",
              "Both dispatcher interfaces return error to the caller; the HTTP layer still answers generic success.",
            ],
          ]}
        />
      </Section>
    </div>
  );
}
