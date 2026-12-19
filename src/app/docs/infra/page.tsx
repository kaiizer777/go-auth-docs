import { Code, KeyTable, PageHeader, Section } from "@/components";

export default function Infra() {
  return (
    <div>
      <PageHeader
        kicker="Concepts"
        title="Infrastructure"
        lede="PostgreSQL over GORM with pgx/v5, versioned SQL migrations, a net/http handler, and configurable CORS."
      />
      <Section title="Database">
        <p>
          The reference adapter is GORM over{" "}
          <code className="font-mono text-[13px] text-zinc-200">pgx/v5/stdlib</code>{" "}
          with pool tunables applied to the underlying{" "}
          <code className="font-mono text-[13px] text-zinc-200">*sql.DB</code>.
          Migrations are owned strictly by SQL files via golang-migrate — no
          AutoMigrate: embedded migrations 000001–000019 cover users, sessions,
          verification tokens, password reset tokens, OAuth accounts, TOTP
          secrets, and claimed emails.
        </p>
      </Section>
      <Section title="Handler">
        <Code
          code={`// Framework-agnostic: standard library net/http handler.
// Mounts /health (with optional handler.WithPinger) plus /auth routes;
// /ready and /version are not mounted.
h := handler.New(cfg, authSvc, handler.WithPinger(store))
mux := http.NewServeMux()
// handler.New (and NewAuthHandler) already wraps SecurityHeaders(&cfg) and CORS(cfg).
// When composing manually, pass *config.Config to SecurityHeaders and config.Config to CORS:
mux.Handle("/", handler.SecurityHeaders(&cfg)(handler.CORS(cfg)(h)))`}
        />
      </Section>
      <Section title="Pool tuning">
        <Code
          code={`cfg := config.DefaultConfig() // MaxOpenConns 25, MaxIdleConns 10
cfg.ConnMaxLifetime = time.Hour     // pooled connection max age
cfg.ConnMaxIdleTime = 30 * time.Minute // idle close threshold`}
        />
      </Section>
      <Section title="Selecting an engine">
        <Code
          syncKey="db-engine"
          tabs={[
            {
              label: "PostgreSQL",
              code: `// github.com/kaiizer777/go-auth/db/gorm@v0.7.0
cfg.DatabaseType = "postgres" // reference adapter: pgx/v5, migrations 000001–000019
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
              code: `// github.com/kaiizer777/go-auth/db/gorm@v0.7.0
cfg.DatabaseType = "mysql" // InnoDB, utf8mb4, migrations 000001–000019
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
              code: `// github.com/kaiizer777/go-auth/db/mongo@v0.7.0
cfg.DatabaseType = "mongodb" // replica set required; standalone fails closed (501)
// (AllowNonTransactionalMongo was removed from MongoDBConfig in v0.7.0)
store, err := mongostore.Connect(cfg)
if err != nil {
    log.Fatal(err)
}
auth, err := goauth.NewWithStore(store, cfg)`,
            },
          ]}
        />
      </Section>
      <Section title="Root facade">
        <KeyTable
          rows={[
            ["goauth.NewWithStore(store, cfg, opts...)", "Build the Auth stack on any db.CoreStore with optional OAuth provider/registry options."],
            ["handler.WithStore(pinger Pinger)", "Accepts handler.Pinger and sets it when no Pinger is already attached (pure assembler) — not a typed db.Store parameter."],
            ["handler.WithPinger(pinger Pinger)", "Attaches or replaces a handler.Pinger for /health database checks."],
            ["gormstore.Connect(cfg) + gormstore.New(gormDB)", "PostgreSQL / MySQL adapter from db/gorm@v0.7.0 submodule."],
            ["mongostore.Connect(cfg)", "MongoDB adapter from db/mongo@v0.7.0 submodule."],
          ]}
        />
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            A nil store returns{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.CodeInvalidConfig</code>.
          </li>
          <li>
            A non-nil store missing{" "}
            <code className="font-mono text-[13px] text-zinc-200">db.AuditStore</code> or{" "}
            <code className="font-mono text-[13px] text-zinc-200">db.AccountStore</code> fails
            boot unconditionally with{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.CodeDatabaseError</code>.
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">db.PasskeyStore</code>{" "}
            (WebAuthn enabled),{" "}
            <code className="font-mono text-[13px] text-zinc-200">db.Store</code> (OAuth
            configured),{" "}
            <code className="font-mono text-[13px] text-zinc-200">db.TwoFactorStore</code> (TOTP
            configured), and{" "}
            <code className="font-mono text-[13px] text-zinc-200">db.MagicLinkBackingStore</code>{" "}
            (magic links enabled) fail boot only when the feature is enabled or
            configured, with{" "}
            <code className="font-mono text-[13px] text-zinc-200">autherr.CodeDatabaseError</code>.
          </li>
        </ul>
      </Section>
    </div>
  );
}
