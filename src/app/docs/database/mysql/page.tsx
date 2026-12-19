import Link from "next/link";
import {
  Callout,
  Code,
  EndpointTable,
  KeyTable,
  PageHeader,
  Section,
  StatusBadge,
} from "@/components";

export default function MySQLDatabase() {
  return (
    <div>
      <PageHeader
        kicker="Databases"
        title="MySQL 8.0+"
        lede="InnoDB storage adapter with mandatory parseTime=true validation, multi-statement migration isolation, utf8mb4_bin email claims, and 1062/1452 error normalization."
      />

      <Section title="DSN & driver setup">
        <p>
          Set{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            DatabaseType = &quot;mysql&quot;
          </code>{" "}
          and pass a Go MySQL DSN.{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            config.Config.Validate()
          </code>{" "}
          enforces{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            parseTime=true
          </code>{" "}
          (case-insensitive) in{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            DatabaseURL
          </code>
          ; omitting it rejects configuration with{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.ErrDatabaseURLInvalid
          </code>
          .
        </p>
        <Code
          syncKey="db-engine"
          tabs={[
            {
              label: "PostgreSQL",
              lang: "go",
              code: `cfg := config.DefaultConfig()
cfg.BaseURL = "https://app.example.com"
cfg.DatabaseType = "postgres"
cfg.DatabaseURL = os.Getenv("DATABASE_URL")

gormDB, err := gormstore.Connect(cfg)
if err != nil {
    log.Fatal(err)
}
store, err := gormstore.New(gormDB)
if err != nil {
    log.Fatal(err)
}
auth, err := goauth.NewWithStore(store, cfg)`,
            },
            {
              label: "MySQL",
              lang: "go",
              code: `cfg := config.DefaultConfig()
cfg.BaseURL = "https://app.example.com"
cfg.DatabaseType = "mysql"
// parseTime=true is mandatory; Validate() returns autherr.ErrDatabaseURLInvalid if missing.
cfg.DatabaseURL = "authuser:secret@tcp(127.0.0.1:3306)/goauth?parseTime=true&charset=utf8mb4&loc=UTC"

gormDB, err := gormstore.Connect(cfg)
if err != nil {
    log.Fatal(err)
}
store, err := gormstore.New(gormDB)
if err != nil {
    log.Fatal(err)
}
auth, err := goauth.NewWithStore(store, cfg)
if err != nil {
    log.Fatal(err)
}`,
            },
            {
              label: "MongoDB",
              lang: "go",
              code: `cfg := config.DefaultConfig()
cfg.BaseURL = "https://app.example.com"
cfg.DatabaseType = "mongodb"
cfg.DatabaseURL = os.Getenv("MONGODB_URI")
cfg.MongoDB.DatabaseName = "goauth"

store, err := mongostore.Connect(cfg)
if err != nil {
    log.Fatal(err)
}
auth, err := goauth.NewWithStore(store, cfg)`,
            },
          ]}
        />
        <Callout variant="security" title="Runtime multiStatements stays disabled">
          <p>
            <code>gormstore.PrepareMySQLMigrationDSN(databaseURL)</code> clones the DSN
            with <code>MultiStatements = true</code> strictly for the migration
            runner. The runtime GORM pool keeps{" "}
            <code>multiStatements=false</code> to eliminate stacked-query risk,
            and <code>config.RedactMySQLDSN</code> strips credentials before
            logging.
          </p>
        </Callout>
        <p>The MySQL adapter exposes the following storage contract:</p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">gormstore.GormStore</code>{" "}
            implements the full{" "}
            <code className="font-mono text-[13px] text-zinc-200">db.Store</code>{" "}
            (<code className="font-mono text-[13px] text-zinc-200">db.CoreStore</code>{" "}
            plus the six optional capability bundles:{" "}
            <code className="font-mono text-[13px] text-zinc-200">OAuthStore</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">TwoFactorStore</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">AccountStore</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">MagicLinkBackingStore</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">PasskeyStore</code>, and{" "}
            <code className="font-mono text-[13px] text-zinc-200">AuditStore</code>).
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">goauth.NewWithStore</code>{" "}
            accepts any{" "}
            <code className="font-mono text-[13px] text-zinc-200">db.CoreStore</code>{" "}
            and fails boot with{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.CodeDatabaseError</code>{" "}
            when an enabled feature&apos;s bundle is missing.
          </li>
          <li>
            The five v1-polish delete methods return{" "}
            <code className="font-mono text-[13px] text-zinc-200">(int64, error)</code>:{" "}
            <code className="font-mono text-[13px] text-zinc-200">SessionStore.Delete</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">SessionStore.DeleteByUserID</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">SessionStore.DeleteExpiredByUserID</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">VerificationTokenStore.DeleteByUserID</code>, and{" "}
            <code className="font-mono text-[13px] text-zinc-200">PasswordResetTokenStore.DeleteByUserID</code>.
          </li>
        </ul>
        <Code
          lang="go"
          code={`rows, err := store.Sessions().DeleteByUserID(ctx, userID)
if err != nil {
    return autherr.Wrap(err, autherr.CodeDatabaseError, "delete sessions")
}
log.Printf("cleared %d sessions for user %s", rows, userID)`}
        />
      </Section>

      <Section title="InnoDB collations & REPEATABLE READ locking">
        <KeyTable
          rows={[
            [
              "utf8mb4",
              "Core InnoDB tables use utf8mb4 for full Unicode support across user profiles and OAuth metadata.",
            ],
            [
              "utf8mb4_bin on claimed_emails",
              "ClaimedEmail.Email uses varchar(255) COLLATE utf8mb4_bin on MySQL so claimed emails are compared byte-for-byte rather than under case- or accent-insensitive collations.",
            ],
            [
              "FOR UPDATE under REPEATABLE READ",
              "lockForUpdate applies clause.Locking{Strength: \"UPDATE\"} in GetByIDExclusive, IncrementCredentialVersion, ClaimWithin, and ReleaseLinkClaim — essential to prevent phantom-read races under MySQL's default REPEATABLE READ isolation.",
            ],
            [
              "Pool defaults",
              "Shares MaxOpenConns (25), MaxIdleConns (10), ConnMaxLifetime (1h), and ConnMaxIdleTime (30m) from config.DefaultConfig().",
            ],
          ]}
        />
      </Section>

      <Section title="Migrations 000001–000019">
        <p>
          Embedded SQL migrations live under{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            migrations/mysql/*.sql
          </code>{" "}
          via{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            defaultMigrationsFS
          </code>{" "}
          (overridable with{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            cfg.MigrationsPath
          </code>
          ).
        </p>
        <div className="flex flex-wrap gap-2 pb-1">
          <StatusBadge status="000001–000008" label="InnoDB core" />
          <StatusBadge status="000009–000019" label="OAuth, TOTP & Claims" />
        </div>
        <KeyTable
          rows={[
            [
              "000001–000008",
              "InnoDB core schema: users, sessions, verification_tokens, password_reset_tokens, session enhancements, credential versioning, oauth_accounts, and totp tables.",
            ],
            [
              "000009–000013",
              "OAuth verified flag, Microsoft OID link deduplication, uq_oauth_accounts_provider_tenant_uid composite index, encrypted OAuth token columns, and TOTP secret_kid.",
            ],
            [
              "000014",
              "Creates claimed_emails with binary collation key enforcement.",
            ],
            [
              "000015",
              "Adds expires_at indexes on verification_tokens and password_reset_tokens (non-transactional DDL; drop partial indexes before re-running).",
            ],
            [
              "000016",
              "Creates the InnoDB audit_logs table with user/created_at and event_type indexes.",
            ],
            [
              "000017",
              "Creates InnoDB webauthn_credentials (unique credential_id, FK cascade to users) and webauthn_challenges (utf8mb4_bin challenge, FK cascade).",
            ],
            [
              "000018",
              "Creates InnoDB magic_link_tokens with a unique token_hash key, user_id/expires_at keys, and FK cascade to users.",
            ],
            [
              "000019",
              "Adds magic_link_tokens.email (VARCHAR(320), default empty) so tokens minted earlier fail closed instead of matching any inbox.",
            ],
          ]}
        />
        <Callout variant="warning" title="Run gormstore.BackfillClaimedEmails explicitly">
          <p>
            <code>gormstore.Connect</code> never populates <code>claimed_emails</code>{" "}
            on boot. Execute{" "}
            <code>gormstore.BackfillClaimedEmails(ctx, database)</code> as an operator
            step; it pages 500 rows per transaction and aborts on duplicate
            normalized email conflicts.
          </p>
        </Callout>
      </Section>

      <Section title="Error normalization">
        <p>
          <code className="font-mono text-[13px] text-zinc-200">
            gormstore.NormalizeMySQLError
          </code>{" "}
          maps{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            *mysqlDriver.MySQLError
          </code>{" "}
          numbers to domain sentinels:
        </p>
        <EndpointTable
          rows={[
            ["1452", "ErrUserNotFound", "Foreign key constraint fails referencing users.id."],
            ["1062", "ErrEmailClaimed", "Duplicate entry on claimed_emails."],
            ["1062", "ErrEmailAlreadyExists", "Duplicate entry on users.email."],
            ["1062", "ErrTOTPCodeReplayed", "Duplicate entry on totp_used_codes."],
            ["1062", "ErrTOTPAlreadyEnabled", "Duplicate entry on totp_secrets."],
            ["1062", "ErrOAuthAccountAlreadyLinked", "Duplicate entry on oauth_accounts."],
          ]}
        />
        <p className="pt-1 text-sm text-zinc-400">
          See also{" "}
          <Link href="/docs/database" className="text-emerald-300 hover:underline">
            database overview
          </Link>
          ,{" "}
          <Link href="/docs/database/postgres" className="text-emerald-300 hover:underline">
            PostgreSQL 16+
          </Link>
          , and{" "}
          <Link href="/docs/database/mongodb" className="text-emerald-300 hover:underline">
            MongoDB 6.0+
          </Link>
          .
        </p>
      </Section>
    </div>
  );
}
