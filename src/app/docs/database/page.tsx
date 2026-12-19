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

export default function Database() {
  return (
    <div>
      <PageHeader
        kicker="Reference"
        title="Database adapters"
        lede="One db.Store abstraction behind three engines: PostgreSQL 16+ as the canonical reference, MySQL 8.0+, and MongoDB 6.0+ — with identical domain semantics on every store."
      />

      <Section title="Storage abstraction">
        <p>
          Domain services program against capability interfaces composed into{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.Store</code>:
          the always-required{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.CoreStore</code>{" "}
          plus six optional bundles —{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.OAuthStore</code>,{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.TwoFactorStore</code>,{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.AccountStore</code>,{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.MagicLinkBackingStore</code>,{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.PasskeyStore</code>, and{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.AuditStore</code>.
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
          when an enabled feature&apos;s optional bundle is missing; a nil store
          returns{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.CodeInvalidConfig
          </code>
          .
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>Services never talk to a driver directly.</li>
          <li>
            IDs are UUIDv4 generated in Go before insert on all engines; there
            are no soft deletes anywhere.
          </li>
        </ul>
        <KeyTable
          rows={[
            ["CoreStore", "Always-required core interface."],
            ["OAuthStore", "OAuth service bundle."],
            ["TwoFactorStore", "TOTP service bundle."],
            ["AccountStore", "User service bundle."],
            ["MagicLinkBackingStore", "Magic-link service bundle."],
            ["PasskeyStore", "Passkey service bundle: Users(), WebAuthn(); no transactions (WebAuthn writes are single statements)."],
            ["AuditStore", "Audit service bundle: AuditLogs()."],
            ["db.Store", "Full composition: embeds CoreStore plus the additional accessors."],
            ["Users() UserStore", "User accounts, credential versions (uint32), and email/ID lookups including exclusive-read row locking."],
            ["Sessions() SessionStore", "Session persistence, refresh token rotation, and idle/absolute expiry queries."],
            ["VerificationTokens() VerificationTokenStore", "Single-use email verification tokens with hash lookup and expiry cleanup."],
            ["PasswordResetTokens() PasswordResetTokenStore", "Single-use password reset tokens scoped to user accounts."],
            ["OAuthAccounts() OAuthAccountStore", "Composed of OAuthLinkStore (provider links keyed by provider_id, provider_tenant_id, provider_user_id) and OAuthTokenGrantStore (encrypted token grants and CAS rotation)."],
            ["TOTP() TOTPStore", "Composed of TOTPSecretStore (persisting db.TOTPSecret in totp_secrets), TOTPBackupCodeStore (UpdateBackupCodesCAS), TOTPRewrapStore, TOTPReplayStore, and TOTPChallengeStore."],
            ["ClaimedEmails() ClaimedEmailStore", "Canonical normalized email claims enforcing cross-account uniqueness before link or signup."],
            ["AuditLogs() AuditLogStore", "Security audit log records with user-scoped listing, filtering, and offset paging."],
            ["WebAuthn() WebAuthnStore", "WebAuthn credentials and ceremony challenges for passkey registration and login."],
            ["MagicLinkTokens() MagicLinkTokenStore", "Single-use magic link tokens with hash lookup and email binding."],
            ["Affected-row deletes (v0.7.0)", "The five delete methods listed below now return (int64, error) so callers can inspect affected rows."],
          ]}
        />
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">CoreStore</code>:{" "}
            <code className="font-mono text-[13px] text-zinc-200">Users()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Sessions()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">VerificationTokens()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">PasswordResetTokens()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">ClaimedEmails()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Transaction(ctx, fn func(txStore Store) error)</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Ping(ctx)</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Close()</code>.
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">OAuthStore</code>:{" "}
            <code className="font-mono text-[13px] text-zinc-200">Users()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Sessions()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">ClaimedEmails()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">OAuthAccounts()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Transaction(...)</code>.
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">TwoFactorStore</code>:{" "}
            <code className="font-mono text-[13px] text-zinc-200">Users()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">TOTP()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Transaction(...)</code>.
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">AccountStore</code>:{" "}
            <code className="font-mono text-[13px] text-zinc-200">Users()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Sessions()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">VerificationTokens()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">PasswordResetTokens()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">ClaimedEmails()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">AuditLogs()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Transaction(...)</code>.
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">MagicLinkBackingStore</code>:{" "}
            <code className="font-mono text-[13px] text-zinc-200">Users()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Sessions()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">VerificationTokens()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">ClaimedEmails()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">MagicLinkTokens()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Transaction(...)</code>.
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">db.Store</code> embeds{" "}
            <code className="font-mono text-[13px] text-zinc-200">CoreStore</code> plus{" "}
            <code className="font-mono text-[13px] text-zinc-200">OAuthAccounts()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">TOTP()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">AuditLogs()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">WebAuthn()</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">MagicLinkTokens()</code>.
          </li>
        </ul>
        <Code
          syncKey="db-engine"
          tabs={[
            {
              label: "PostgreSQL",
              lang: "go",
              code: `// github.com/kaiizer777/go-auth/db/gorm@v0.7.0 (standalone submodule)
cfg := config.DefaultConfig()
cfg.DatabaseType = "postgres"
cfg.DatabaseURL = os.Getenv("DATABASE_URL") // postgres://...

gormDB, err := gormstore.Connect(cfg) // connects via pgx/v5/stdlib + runs 000001-000019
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
              code: `// github.com/kaiizer777/go-auth/db/gorm@v0.7.0 (standalone submodule)
cfg := config.DefaultConfig()
cfg.DatabaseType = "mysql"
cfg.DatabaseURL = os.Getenv("DATABASE_URL") // requires parseTime=true

gormDB, err := gormstore.Connect(cfg) // InnoDB adapter + runs mysql/000001-000019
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
              code: `// github.com/kaiizer777/go-auth/db/mongo@v0.7.0 (standalone submodule)
cfg := config.DefaultConfig()
cfg.DatabaseType = "mongodb"
cfg.DatabaseURL = os.Getenv("MONGODB_URI")
cfg.MongoDB.Database = "goauth"

store, err := mongostore.Connect(cfg) // mongo-driver/v2 + EnsureIndexes across 13 collections
if err != nil {
    log.Fatal(err)
}
auth, err := goauth.NewWithStore(store, cfg)`,
            },
          ]}
        />
        <p>
          Need a custom storage backend or in-memory test double? Implement the
          capability interfaces you need (or the full{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.Store</code>)
          and pass the store directly to{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            goauth.NewWithStore(store, cfg)
          </code>
          . A nil store returns{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.CodeInvalidConfig
          </code>
          ; missing optional bundles fail boot with{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            autherr.CodeDatabaseError
          </code>
          .
        </p>
        <Code
          lang="go"
          code={`// Inject a custom db.Store implementation at the edge.
auth, err := goauth.NewWithStore(myStore, cfg)
if err != nil {
    log.Fatal(err)
}`}
        />
        <p>
          The five v1-polish delete methods return{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            (int64, error)
          </code>{" "}
          so callers can inspect affected rows:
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
        <Code
          lang="go"
          code={`now := time.Now().UTC()
idleCutoff := now.Add(-cfg.Session.IdleTimeout)

rows, err := store.Sessions().Delete(ctx, sessionID)
if err != nil {
    return err
}
if rows == 0 {
    slog.InfoContext(ctx, "session already gone", "session_id", sessionID)
}

expiredRows, err := store.Sessions().DeleteExpiredByUserID(ctx, userID, now, idleCutoff)
if err != nil {
    return err
}
slog.InfoContext(ctx, "expired sessions pruned", "user_id", userID, "rows", expiredRows)`}
        />
      </Section>

      <Section title="Engines">
        <KeyTable
          rows={[
            [
              "PostgreSQL 16+ (reference)",
              "GORM over pgx/v5/stdlib; embedded golang-migrate SQL files 000001–000019 with FOR UPDATE locking and shared SQL error normalization.",
            ],
            [
              "MySQL 8.0+",
              "GORM InnoDB adapter with migrations 000001–000019, mandatory parseTime=true, utf8mb4_bin on claimed_emails, and PrepareMySQLMigrationDSN.",
            ],
            [
              "MongoDB 6.0+",
              "Native mongo-driver/v2 with BSON models, 13-collection EnsureIndexes, TTL expiry indexes, and replica-set transactions.",
            ],
          ]}
        />
        <div className="grid gap-3 pt-1 sm:grid-cols-3">
          <Link
            href="/docs/database/postgres"
            className="group rounded-lg border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-emerald-400/40 hover:bg-zinc-900/80"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-semibold text-zinc-100 group-hover:text-emerald-300">
                PostgreSQL 16+
              </span>
              <StatusBadge status="000001–19" label="SQL" />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              pgx/v5/stdlib pool tuning, FOR UPDATE locking, 23505/23503 mapping, and ClaimedEmail backfill.
            </p>
          </Link>
          <Link
            href="/docs/database/mysql"
            className="group rounded-lg border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-emerald-400/40 hover:bg-zinc-900/80"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-semibold text-zinc-100 group-hover:text-emerald-300">
                MySQL 8.0+
              </span>
              <StatusBadge status="utf8mb4" label="InnoDB" />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              parseTime=true, PrepareMySQLMigrationDSN, utf8mb4_bin claim keys, and 1062/1452 mapping.
            </p>
          </Link>
          <Link
            href="/docs/database/mongodb"
            className="group rounded-lg border border-zinc-800 bg-zinc-900/40 p-4 transition-colors hover:border-emerald-400/40 hover:bg-zinc-900/80"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-sm font-semibold text-zinc-100 group-hover:text-emerald-300">
                MongoDB 6.0+
              </span>
              <StatusBadge status="13" label="collections" />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-zinc-400">
              Replica-set sessions, EnsureIndexes, TTL cleanup, 11000 normalization, and BSON backfills.
            </p>
          </Link>
        </div>
        <Callout variant="warning" title="Standalone MongoDB is fail-closed">
          <p>
            Multi-document transactions require a replica set. Standalone nodes
            return <StatusBadge status={501} label="TRANSACTION_UNSUPPORTED" />.
            The former{" "}
            <code className="font-mono text-[13px] text-zinc-200">MongoDBConfig.AllowNonTransactionalMongo</code>{" "}
            field was removed completely from the struct in v0.7.0 (formerly rejected as{" "}
            <code className="font-mono text-[13px] text-zinc-200">true</code> in 0.4.0 with{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.ErrInvalidConfig</code>
            ) — deploy a replica set instead.
          </p>
        </Callout>
      </Section>

      <Section title="Parity rules">
        <KeyTable
          rows={[
            [
              "Cascade deletes",
              "User deletion purges sessions, tokens, OAuth links, TOTP rows, and claimed emails on every engine (SQL ON DELETE CASCADE; explicit purge in MongoDB).",
            ],
            [
              "Duplicate & FK mapping",
              "PostgreSQL 23505/23503 and MySQL 1062/1452 (via gormstore.NormalizeMySQLError) plus MongoDB 11000 (via mongostore.NormalizeMongoError) map to ErrEmailClaimed, ErrEmailAlreadyExists, ErrTOTPCodeReplayed, ErrTOTPAlreadyEnabled, ErrOAuthAccountAlreadyLinked, and ErrUserNotFound.",
            ],
            [
              "500 sanitization",
              "DATABASE_ADAPTER_FAILED is emitted as generic INTERNAL_ERROR (\"internal server error\") on the wire; diagnostics stay in zero-leak slog only.",
            ],
            [
              "URL redaction",
              "config.RedactURL and config.RedactMySQLDSN sanitize postgres, MySQL DSN, and MongoDB URIs before logging.",
            ],
          ]}
        />
      </Section>

      <Section title="Transactions at the boundary">
        <Code
          lang="go"
          code={`// Multi-write domain operations cross one atomic boundary.
// Standalone MongoDB without a replica set returns
// 501 TRANSACTION_UNSUPPORTED here (fail-closed; no opt-in).
if err := store.Transaction(ctx, func(tx db.Store) error {
    if err := tx.Users().Create(ctx, user); err != nil {
        return err // SQL 23505/1062 or Mongo 11000 → domain sentinels
    }
    return tx.Sessions().Create(ctx, sess)
}); err != nil {
    autherr.WriteJSON(w, err)
    return
}`}
        />
      </Section>

      <Section title="Errors">
        <div className="flex flex-wrap gap-2 pb-1">
          <StatusBadge status={500} label="DATABASE_UNSUPPORTED" />
          <StatusBadge status={501} label="TRANSACTION_UNSUPPORTED" />
          <StatusBadge status={500} label="DATABASE_ADAPTER_FAILED" />
        </div>
        <EndpointTable
          rows={[
            ["500", "DATABASE_UNSUPPORTED", "Unknown cfg.DatabaseType value."],
            ["501", "TRANSACTION_UNSUPPORTED", "Standalone MongoDB always fails closed; AllowNonTransactionalMongo was removed completely from MongoDBConfig in v0.7.0 (formerly rejected as true in 0.4.0)."],
            ["500", "DATABASE_ADAPTER_FAILED", "Wired as INTERNAL_ERROR; check server logs, not the HTTP response."],
          ]}
        />
      </Section>
    </div>
  );
}
