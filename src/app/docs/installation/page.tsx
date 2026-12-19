import Link from "next/link";
import { Callout, Code, KeyTable, PageHeader, Section } from "@/components";
import styles from "./installation.module.css";

export default function Installation() {
  return (
    <div className={styles.surface}>
      <PageHeader
        kicker="Getting Started"
        title="Installation"
        lede="Add GO-Auth to your module, check the Go toolchain, and point it at a supported database."
      />
      <Section title="Prerequisites">
        <KeyTable
          rows={[
            ["Go 1.26+", "Required toolchain floor per go.mod."],
            ["PostgreSQL 16+", "Primary reference store adapter."],
            ["MySQL 8.0+", "Supported adapter; DSN secrets stay redacted in logs."],
            ["MongoDB 6.0+", "Supported adapter via the same db.Store interface."],
            ["Storage contract", "Adapters implement db.Store (db.CoreStore plus six optional capability bundles). goauth.NewWithStore accepts any db.CoreStore and fails boot with autherr.CodeDatabaseError when an enabled feature's bundle is missing; a nil store returns autherr.CodeInvalidConfig."],
          ]}
        />
      </Section>
      <Section title="Install">
        <Code
          code={`go get github.com/kaiizer777/go-auth@v0.7.0
# Plus your storage adapter submodule:
go get github.com/kaiizer777/go-auth/db/gorm@v0.7.0   # PostgreSQL / MySQL
# or:
go get github.com/kaiizer777/go-auth/db/mongo@v0.7.0  # MongoDB`}
          lang="sh"
        />
      </Section>
      <Section title="Point at a database">
        <p>
          <code>DatabaseType</code> selects the engine and <code>DATABASE_URL</code>{" "}
          supplies the connection string; credentials never live
          in committed config. The adapter comparison lives on the{" "}
          <Link href="/docs/database" className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60">
            database page
          </Link>
          .
        </p>
        <Code
          syncKey="db-engine"
          tabs={[
            {
              label: "PostgreSQL",
              lang: "sh",
              code: `export DATABASE_URL="postgres://app:[REDACTED]@localhost:5432/goauth?sslmode=require"
go run ./...`,
            },
            {
              label: "MySQL",
              lang: "sh",
              code: `export DATABASE_URL="app:[REDACTED]@tcp(localhost:3306)/goauth?parseTime=true"
go run ./...`,
            },
            {
              label: "MongoDB",
              lang: "sh",
              code: `export DATABASE_URL="mongodb://app:[REDACTED]@localhost:27017/goauth?replicaSet=rs0"
go run ./...`,
            },
          ]}
        />
        <Callout variant="warning" title="No credentials in code">
          <p>
            Never paste real DSNs or secrets into config files you commit.
            config.RedactURL redacts connection strings in logs; keep real
            values in environment or secret management.
          </p>
        </Callout>
      </Section>
      <Section title="Verify the install">
        <Code
          code={`cfg := config.DefaultConfig()
cfg.DatabaseURL = os.Getenv("DATABASE_URL") // required
cfg.BaseURL = "https://app.example.com"       // required
if err := cfg.Validate(); err != nil {
    log.Fatalf("invalid config: %v", err) // autherr.CodeInvalidConfig → fix before serving
}`}
        />
      </Section>
      <Section title="Next">
        <p>
          Continue to{" "}
          <Link href="/docs/getting-started" className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60">
            getting started
          </Link>{" "}
          for the map, then{" "}
          <Link href="/docs/quickstart" className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60">
            quickstart
          </Link>{" "}
          for the first running handler. Upgrading from v0.5.0? See the{" "}
          <Link href="/docs/changelog" className="text-zinc-50 underline decoration-white/30 underline-offset-4 hover:text-white hover:decoration-white/60">
            changelog
          </Link>{" "}
          for the breaking changes and upgrade checklist before you
          bump the pin.
        </p>
      </Section>
    </div>
  );
}
