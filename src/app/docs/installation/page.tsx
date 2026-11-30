import { Callout, Code, KeyTable, PageHeader, Section } from "@/components";

export default function Installation() {
  return (
    <div>
      <PageHeader
        kicker="Getting started"
        title="Installation"
        lede="Add go-auth to your module, check the Go toolchain, and point it at a supported database."
      />
      <Section title="Prerequisites">
        <KeyTable
          rows={[
            ["Go 1.26+", "Required toolchain floor per go.mod."],
            ["PostgreSQL", "Primary reference store adapter."],
            ["MySQL 8.0+", "Supported adapter; DSN secrets stay redacted in logs."],
            ["MongoDB 6.0+", "Supported adapter via the same Store interface."],
          ]}
        />
      </Section>
      <Section title="Install">
        <Code code={`go get github.com/kaiizer777/go-auth`} />
      </Section>
      <Section title="Database choice">
        <p>
          Pick one store adapter. Connection tuning (MaxOpenConns, MaxIdleConns,
          ConnMaxLifetime, ConnMaxIdleTime) lives on config.Config; the adapter
          comparison lives on the database page.
        </p>
      </Section>
      <Section title="Next">
        <p>
          Continue to getting started for the V1 phase map, then quickstart for
          the first running handler.
        </p>
        <Callout variant="warning" title="No credentials in code">
          <p>
            Never paste real DSNs or secrets into config files you commit.
            config.RedactURL redacts connection strings in logs; keep real
            values in environment or secret management.
          </p>
        </Callout>
      </Section>
    </div>
  );
}
