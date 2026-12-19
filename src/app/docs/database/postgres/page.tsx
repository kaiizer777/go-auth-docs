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

export default function PostgresDatabase() {
  return (
    <div>
      <PageHeader
        kicker="Databases"
        title="PostgreSQL 16+"
        lede="Canonical reference engine backed by GORM over pgx/v5/stdlib, embedded golang-migrate SQL migrations 000001–000019, and FOR UPDATE row locking."
      />

      <Section title="Driver & connection setup">
        <p>
          PostgreSQL is the reference{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.Store</code>{" "}
          implementation:{" "}
          <code className="font-mono text-[13px] text-zinc-200">gormstore.GormStore</code>{" "}
          implements the full{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.Store</code>{" "}
          (<code className="font-mono text-[13px] text-zinc-200">db.CoreStore</code>{" "}
          plus the six optional capability bundles).
        </p>
        <p>
          <code className="font-mono text-[13px] text-zinc-200">
            goauth.NewWithStore
          </code>{" "}
          accepts any{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.CoreStore</code>{" "}
          and fails boot with{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.CodeDatabaseError
          </code>{" "}
          when an enabled feature&apos;s bundle is missing (a nil store returns{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.CodeInvalidConfig
          </code>
          ).
        </p>
        <p>
          Calling{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            gormstore.Connect(cfg)
          </code>{" "}
          from{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            github.com/kaiizer777/go-auth/db/gorm@v0.7.0
          </code>{" "}
          with{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            DatabaseType = &quot;postgres&quot;
          </code>{" "}
          uses the{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            pgx/v5/stdlib
          </code>{" "}
          SQL driver, configures the connection pool, and applies embedded SQL
          migrations before you wrap it with{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            gormstore.New(gormDB)
          </code>{" "}
          and pass the store to{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            goauth.NewWithStore(store, cfg)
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
cfg.DatabaseURL = os.Getenv("DATABASE_URL") // postgres://user:pass@host:5432/goauth?sslmode=require

// Pool defaults from config.DefaultConfig():
cfg.MaxOpenConns = 25
cfg.MaxIdleConns = 10
cfg.ConnMaxLifetime = time.Hour
cfg.ConnMaxIdleTime = 30 * time.Minute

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
              label: "MySQL",
              lang: "go",
              code: `cfg := config.DefaultConfig()
cfg.BaseURL = "https://app.example.com"
cfg.DatabaseType = "mysql"
cfg.DatabaseURL = os.Getenv("DATABASE_URL") // user:pass@tcp(host:3306)/goauth?parseTime=true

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
        <p>
          Five delete methods changed to return{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            (int64, error)
          </code>{" "}
          in v0.7.0:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">SessionStore.Delete</code>
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">SessionStore.DeleteByUserID</code>
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">SessionStore.DeleteExpiredByUserID</code>
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">VerificationTokenStore.DeleteByUserID</code>
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">PasswordResetTokenStore.DeleteByUserID</code>
          </li>
        </ul>
        <p>
          Identifiers are{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            github.com/google/uuid
          </code>{" "}
          <code className="font-mono text-[13px] text-zinc-200">uuid.UUID</code>{" "}
          values (v1.6.0, intentionally retained as the v1 identifier type);{" "}
          <code className="font-mono text-[13px] text-zinc-200">uuid.Nil</code>{" "}
          is the unset sentinel.
        </p>
        <Code
          lang="go"
          code={`rows, err := store.Sessions().Delete(ctx, sessionID)
if err != nil {
    return autherr.Wrap(err, autherr.CodeDatabaseError, "delete session")
}
slog.InfoContext(ctx, "deleted session rows", "rows", rows)`}
        />
      </Section>

      <Section title="Connection pool defaults">
        <KeyTable
          rows={[
            ["MaxOpenConns (25)", "Maximum concurrent open PostgreSQL connections."],
            ["MaxIdleConns (10)", "Warm idle connections retained in the pool."],
            ["ConnMaxLifetime (1h)", "Maximum lifetime of any pooled connection before recycling."],
            ["ConnMaxIdleTime (30m)", "Maximum idle duration before a connection is closed."],
          ]}
        />
        <Callout variant="security" title="Redact connection strings in logs">
          <p>
            PostgreSQL URLs embed credentials. Always wrap{" "}
            <code className="font-mono text-[13px] text-zinc-200">cfg.DatabaseURL</code>{" "}
            in{" "}
            <code className="font-mono text-[13px] text-zinc-200">config.RedactURL</code>{" "}
            before emitting diagnostic logs.
          </p>
        </Callout>
      </Section>

      <Section title="Row locking & concurrency">
        <p>
          Inside transactions,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            lockForUpdate
          </code>{" "}
          attaches{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            clause.Locking&#123;Strength: &quot;UPDATE&quot;&#125;
          </code>{" "}
          (<code className="font-mono text-[13px] text-zinc-200">FOR UPDATE</code>)
          on PostgreSQL to serialize concurrent state transitions on user rows
          and email claims:
        </p>
        <KeyTable
          rows={[
            ["GetByIDExclusive", "Locks the target user row before credential or profile updates (exclusive-read; replaces GetByIDForUpdate)."],
            ["IncrementCredentialVersion", "Atomically bumps credential_version under row lock to invalidate older tokens."],
            ["ClaimWithin", "Serializes claimed_emails insert/verify checks inside the active transaction."],
            ["ReleaseLinkClaim", "Safely releases an email claim when unlinking or cleaning up a user."],
          ]}
        />
      </Section>

      <Section title="Migrations 000001–000019">
        <p>
          <code className="font-mono text-[13px] text-zinc-200">
            gormstore.Connect
          </code>{" "}
          embeds{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            migrations/*.sql
          </code>{" "}
          via{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            defaultMigrationsFS
          </code>{" "}
          (or loads a custom directory from{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            cfg.MigrationsPath
          </code>
          ).
        </p>
        <div className="flex flex-wrap gap-2 pb-1">
          <StatusBadge status="000001–000008" label="Core schema" />
          <StatusBadge status="000009–000019" label="OAuth, TOTP & Claims" />
        </div>
        <KeyTable
          rows={[
            [
              "000001–000008",
              "Core tables: users, sessions (plus phase-4 columns and credential_version), verification_tokens, password_reset_tokens, oauth_accounts, and totp_secrets/totp_used_codes.",
            ],
            [
              "000009",
              "Adds oauth_accounts.verified to track provider-verified email status.",
            ],
            [
              "000010",
              "Resolves and deduplicates legacy Microsoft Entra ID OID links.",
            ],
            [
              "000011",
              "Adds provider_tenant_id and the uq_oauth_accounts_provider_tenant_uid composite unique index on (provider_id, provider_tenant_id, provider_user_id).",
            ],
            [
              "000012",
              "Adds encrypted OAuth provider access/refresh token columns.",
            ],
            [
              "000013",
              "Adds totp_secrets.secret_kid for keyring rotation of TOTP secrets.",
            ],
            [
              "000014",
              "Creates the claimed_emails table enforcing canonical normalized email uniqueness.",
            ],
            [
              "000015",
              "Adds expires_at indexes idx_verification_tokens_expires_at and idx_password_reset_tokens_expires_at.",
            ],
            [
              "000016",
              "Creates audit_logs (id, user_id, event_type, ip_address, user_agent, metadata, created_at) with user/created_at and event_type indexes.",
            ],
            [
              "000017",
              "Creates webauthn_credentials and webauthn_challenges, both cascading from users; adds user_id and expires_at indexes.",
            ],
            [
              "000018",
              "Creates magic_link_tokens with a unique token_hash index plus user_id and expires_at indexes, cascading from users.",
            ],
            [
              "000019",
              "Adds magic_link_tokens.email (VARCHAR(320), default empty) so tokens minted earlier fail closed instead of matching any inbox.",
            ],
            [
              "0.4.0 token GC",
              "Adds expires_at purge indexes for verification_tokens and password_reset_tokens (session stores already purge via DeleteExpired); managed-Postgres boots without CREATE EXTENSION (uuid-ossp dropped from 000001). gormstore.Connect returns CodeInvalidConfig for mongo or unsupported DatabaseType values.",
            ],
          ]}
        />
        <Callout variant="warning" title="Claimed emails backfill is an operator step">
          <p>
            Migration <code>000014</code> creates <code>claimed_emails</code>{" "}
            without populating existing accounts on boot. Run{" "}
            <code>gormstore.BackfillClaimedEmails(ctx, database)</code> explicitly during
            maintenance: it pages 500 rows per transaction and aborts with
            conflict details if two accounts hold the same normalized address.
          </p>
        </Callout>
        <Code
          lang="go"
          code={`res, err := gormstore.BackfillClaimedEmails(ctx, gormDB)
if err != nil {
    // Aborts on multi-owner normalized email conflicts
    log.Fatalf("claimed_emails backfill failed: %v", err)
}
log.Printf("claimed_emails backfilled: %+v", res)`}
        />
      </Section>

      <Section title="Error normalization">
        <p>
          PostgreSQL{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            *pgconn.PgError
          </code>{" "}
          codes are normalized by the shared SQL error normalizer{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            gormstore.NormalizeMySQLError
          </code>{" "}
          (shared across both MySQL and PostgreSQL):
        </p>
        <EndpointTable
          rows={[
            ["23503", "ErrUserNotFound", "Foreign key violation when referencing a missing user row."],
            ["23505", "ErrEmailClaimed", "Unique constraint violation on claimed_emails."],
            ["23505", "ErrEmailAlreadyExists", "Unique constraint violation on users.email."],
            ["23505", "ErrTOTPCodeReplayed", "Unique constraint violation on totp_used_codes."],
            ["23505", "ErrTOTPAlreadyEnabled", "Unique constraint violation on totp_secrets."],
            ["23505", "ErrOAuthAccountAlreadyLinked", "Unique constraint violation on oauth_accounts."],
          ]}
        />
        <p className="pt-1 text-sm text-zinc-400">
          See also{" "}
          <Link href="/docs/database" className="text-emerald-300 hover:underline">
            database overview
          </Link>
          ,{" "}
          <Link href="/docs/database/mysql" className="text-emerald-300 hover:underline">
            MySQL 8.0+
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
