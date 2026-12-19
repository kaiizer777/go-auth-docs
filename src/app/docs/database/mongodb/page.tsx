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

export default function MongoDatabase() {
  return (
    <div>
      <PageHeader
        kicker="Databases"
        title="MongoDB 6.0+"
        lede="Native mongo-driver/v2 adapter with replica-set transactions, 13-collection EnsureIndexes provisioning, TTL expiry indexes, and BSON backfills."
      />

      <Section title="Connection & MongoDBConfig">
        <p>
          Setting{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            DatabaseType = &quot;mongodb&quot;
          </code>{" "}
          invokes{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            mongostore.Connect(cfg)
          </code>{" "}
          with{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            readpref.Primary()
          </code>{" "}
          and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            writeconcern.Majority()
          </code>
          . After pinging the primary, startup runs{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            VerifyOAuthAccountTenantScope
          </code>
          ,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            EnsureIndexes
          </code>
          ,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            BackfillOAuthAccountVerified
          </code>
          , and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            BackfillMicrosoftOIDLinks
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
cfg.DatabaseURL = os.Getenv("DATABASE_URL") // parseTime=true required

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
              code: `// github.com/kaiizer777/go-auth/db/mongo@v0.7.0 (separate Go submodule)
cfg := config.DefaultConfig()
cfg.BaseURL = "https://app.example.com"
cfg.DatabaseType = "mongodb"
cfg.DatabaseURL = os.Getenv("MONGODB_URI") // mongodb+srv://... or replicaSet URI
cfg.MongoDB = config.MongoDBConfig{
    DatabaseName:             "goauth",
    ConnectTimeout:           10 * time.Second,
    ServerSelectionTimeout:   10 * time.Second,
    MaxConnIdleTime:          30 * time.Minute,
    // AllowNonTransactionalMongo was removed completely from MongoDBConfig in
    // v0.7.0 (formerly rejected as true in 0.4.0); standalone nodes fail closed.
}

store, err := mongostore.Connect(cfg)
if err != nil {
    log.Fatal(err)
}
auth, err := goauth.NewWithStore(store, cfg)
if err != nil {
    log.Fatal(err)
}`,
            },
          ]}
        />
        <KeyTable
          rows={[
            ["Database / DatabaseName", "Target database name string when connecting via DatabaseURL."],
            ["ConnectTimeout", "TCP/TLS handshake timeout for mongo-driver/v2 client connections."],
            ["ServerSelectionTimeout", "Maximum time waiting for a primary/replica-set node selection."],
            ["MaxConnIdleTime", "Maximum idle duration for pooled MongoDB sockets."],
            ["AllowNonTransactionalMongo", "Removed completely from MongoDBConfig in v0.7.0 (formerly rejected as true in 0.4.0). Deploy a replica set instead."],
          ]}
        />
        <p>The MongoDB adapter exposes the following storage contract:</p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">mongostore.MongoStore</code>{" "}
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

      <Section title="Replica-set transactions">
        <p>
          Multi-document{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            Transaction(ctx, fn)
          </code>{" "}
          boundaries require a MongoDB replica set or sharded cluster. When
          running against a standalone node (server error codes{" "}
          <code className="font-mono text-[13px] text-zinc-200">115</code>,{" "}
          <code className="font-mono text-[13px] text-zinc-200">20</code>, or{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            CommandNotSupportedOnStandalone
          </code>
          ), the adapter fails closed with{" "}
          <StatusBadge status={501} label="TRANSACTION_UNSUPPORTED" />.
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            The former{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              AllowNonTransactionalMongo
            </code>{" "}
            field was removed completely from{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              MongoDBConfig
            </code>{" "}
            in v0.7.0 (formerly rejected as{" "}
            <code className="font-mono text-[13px] text-zinc-200">true</code> in
            0.4.0 with{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              autherr.ErrInvalidConfig
            </code>
            ).
          </li>
          <li>
            Mongo read paths no longer issue{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              updated_at
            </code>{" "}
            mutations on exclusive reads.
          </li>
        </ul>
        <Callout variant="warning" title="AllowNonTransactionalMongo removed in v0.7.0">
          <p>
            Running without session isolation allows partial writes across
            users, sessions, OAuth links, and claimed emails during concurrent
            failures. Always deploy a replica set in production.
          </p>
        </Callout>
      </Section>

      <Section title="Collections & EnsureIndexes">
        <p>
          <code className="font-mono text-[13px] text-zinc-200">
            EnsureIndexes(ctx, database)
          </code>{" "}
          idempotently provisions indexes across all thirteen collections and
          explicitly drops the legacy{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            uq_oauth_accounts_provider_uid
          </code>{" "}
          index in favor of tenant-scoped uniqueness:
        </p>
        <KeyTable
          rows={[
            ["magic_link_tokens", "Unique token hash index, user_id index plus expires_at TTL index (ExpireAfterSeconds(0))."],
            ["users", "Unique index uq_users_email with locale \"en\" strength-2 case-insensitive collation."],
            ["sessions", "Unique session token index plus ttl_sessions_expiry (ExpireAfterSeconds(0))."],
            ["verification_tokens", "Token hash index plus ttl_verification_tokens_expiry (ExpireAfterSeconds(0))."],
            ["password_reset_tokens", "Token hash index plus ttl_password_reset_tokens_expiry (ExpireAfterSeconds(0))."],
            ["claimed_emails", "Unique canonical normalized email claim index."],
            ["audit_logs", "Compound user_id + created_at (descending) index plus event_type index."],
            ["webauthn_credentials", "Unique credential_id index plus user_id index."],
            ["webauthn_challenges", "Unique challenge index plus ttl_webauthn_challenges_expires_at (ExpireAfterSeconds(0))."],
            ["oauth_accounts", "Tenant-scoped unique index; drops legacy uq_oauth_accounts_provider_uid during startup."],
            ["totp_secrets", "Unique per-user TOTP secret index."],
            ["totp_used_codes", "Replay-guard unique index plus ttl_totp_used_codes_expiry (ExpireAfterSeconds(300))."],
            ["two_factor_tokens", "Challenge token index plus ttl_two_factor_tokens_expiry (ExpireAfterSeconds(0))."],
          ]}
        />
      </Section>

      <Section title="Backfills & error normalization">
        <p>
          Startup automatically runs{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            BackfillOAuthAccountVerified
          </code>{" "}
          and{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            BackfillMicrosoftOIDLinks
          </code>
          . For{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            claimed_emails
          </code>
          , invoke{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            mongostore.BackfillClaimedEmails(ctx, database)
          </code>{" "}
          explicitly — it streams 500-document batches with idempotent{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            $setOnInsert
          </code>{" "}
          promotion and aborts on multi-owner conflicts.
        </p>
        <Code
          lang="go"
          code={`err := mongostore.BackfillClaimedEmails(ctx, mongoDB)
if err != nil {
    // Aborts on multi-owner normalized email conflicts
    log.Fatalf("mongo claimed_emails backfill failed: %v", err)
}
log.Println("mongo claimed_emails backfill completed")`}
        />
        <p>
          <code className="font-mono text-[13px] text-zinc-200">
            NormalizeMongoError(err)
          </code>{" "}
          maps duplicate-key errors (code{" "}
          <code className="font-mono text-[13px] text-zinc-200">11000</code> /{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            mongo.IsDuplicateKeyError
          </code>
          ) to the same domain sentinels as SQL engines:
        </p>
        <EndpointTable
          rows={[
            ["11000", "ErrEmailClaimed", "Duplicate key on claimed_emails."],
            ["11000", "ErrEmailAlreadyExists", "Duplicate key on users (uq_users_email)."],
            ["11000", "ErrTOTPCodeReplayed", "Duplicate key on totp_used_codes."],
            ["11000", "ErrTOTPAlreadyEnabled", "Duplicate key on totp_secrets."],
            ["11000", "ErrOAuthAccountAlreadyLinked", "Duplicate key on oauth_accounts."],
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
          <Link href="/docs/database/mysql" className="text-emerald-300 hover:underline">
            MySQL 8.0+
          </Link>
          .
        </p>
      </Section>
    </div>
  );
}
