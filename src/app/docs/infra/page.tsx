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
          AutoMigrate: 000001 users, 000002 sessions, 000003 verification
          tokens, 000004 password reset tokens.
        </p>
      </Section>
      <Section title="Handler">
        <Code
          code={`// Framework-agnostic: standard library mux.\n// Mounts /health, /ready, /version plus the /auth routes.\nmux := http.NewServeMux()\nhandler := SecurityHeaders(cfg)(CORS(cfg)(mux))`}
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
          tabs={[
            {
              label: "PostgreSQL",
              code: `cfg.DatabaseType = "postgres" // reference adapter: pgx/v5, migrations 000001–000008
auth, err := goauth.New(cfg)`,
            },
            {
              label: "MySQL",
              code: `cfg.DatabaseType = "mysql" // InnoDB, utf8mb4/unicode_ci, migrations 000001–000008
auth, err := goauth.New(cfg)`,
            },
            {
              label: "MongoDB",
              code: `cfg.DatabaseType = "mongodb" // replica set required; standalone fails closed (501)
// unless AllowNonTransactionalMongo opts into dev mode
auth, err := goauth.New(cfg)`,
            },
          ]}
        />
      </Section>
      <Section title="Root facade">
        <KeyTable
          rows={[
            ["goauth.New(cfg)", "Build the Auth stack with the configured store."],
            ["goauth.NewWithStore(store, cfg)", "Inject a custom db.Store (e.g. MySQL, MongoDB)."],
            ["goauth.NewWithDB(db, cfg)", "Backward-compatible GORM constructor."],
          ]}
        />
      </Section>
    </div>
  );
}
