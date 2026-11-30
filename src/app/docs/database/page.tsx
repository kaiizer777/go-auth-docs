import { Callout, Code, EndpointTable, KeyTable, PageHeader, Section } from "@/components";

export default function Database() {
  return (
    <div>
      <PageHeader
        kicker="Reference"
        title="Database adapters"
        lede="One db.Store abstraction behind three engines: PostgreSQL as the canonical reference, MySQL 8, and MongoDB 6 — with identical domain semantics on every store."
      />
      <Section title="Storage abstraction">
        <p>
          Domain services (auth, session, OAuth, TOTP) program against the{" "}
          <code className="font-mono text-[13px] text-zinc-200">db.Store</code>{" "}
          interface — per-domain sub-stores plus an atomic{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            Transaction(ctx, fn)
          </code>{" "}
          boundary — never against a driver directly. IDs are UUIDv4 generated
          in Go before insert on all engines; there are no soft deletes
          anywhere.
        </p>
        <Code
          code={`// Pick an engine at the edge; everything downstream is identical.
auth, err := goauth.New(cfg) // postgres | mysql | mongodb via cfg.DatabaseType
// ...or inject your own implementation:
auth, err = goauth.NewWithStore(myStore, cfg)`}
        />
      </Section>
      <Section title="Engines">
        <KeyTable
          rows={[
            ["PostgreSQL (reference)", "GORM over pgx/v5/stdlib; versioned golang-migrate SQL files 000001–000008. Zero regressions when other engines were added."],
            ["MySQL 8.0+", "GORM adapter with InnoDB migrations 000001–000008 (utf8mb4/unicode_ci); 1062 duplicate errors mapped to domain sentinels."],
            ["MongoDB 6.0+", "Native mongo-driver v2 with BSON models, idempotent index provisioning, and TTL indexes on ephemeral collections."],
          ]}
        />
        <Callout variant="warning" title="Standalone MongoDB is fail-closed">
          <p>
            Multi-document transactions require a replica set. Standalone nodes
            return 501 TRANSACTION_UNSUPPORTED unless you explicitly opt into
            non-transactional dev mode with AllowNonTransactionalMongo.
          </p>
        </Callout>
      </Section>
      <Section title="Parity rules">
        <KeyTable
          rows={[
            ["Cascade deletes", "User deletion purges sessions, tokens, OAuth links, and TOTP rows on every engine (SQL ON DELETE CASCADE; explicit purge in Mongo)."],
            ["Duplicate mapping", "MySQL 1062 and Mongo 11000 become ErrEmailAlreadyExists, ErrTotpCodeReplayed, ErrOAuthAccountAlreadyLinked."],
            ["500 sanitization", "DATABASE_ADAPTER_FAILED is emitted as generic INTERNAL_ERROR on the wire; diagnostics stay in zero-leak slog only."],
            ["URL redaction", "config.RedactURL sanitizes postgres, MySQL DSN, and MongoDB URIs in logs."],
          ]}
        />
      </Section>
      <Section title="Transactions at the boundary">
        <Code
          code={`// Multi-write domain operations cross one atomic boundary.
// Standalone MongoDB without a replica set returns
// 501 TRANSACTION_UNSUPPORTED here unless dev mode is opted in.
if err := store.Transaction(ctx, func(tx db.Store) error {
    if err := tx.CreateUser(ctx, user); err != nil {
        return err // MySQL 1062 / Mongo 11000 → domain sentinels above
    }
    return tx.CreateSession(ctx, sess)
}); err != nil {
    errors.WriteHTTP(w, err)
    return
}`}
        />
      </Section>
      <Section title="Errors">
        <EndpointTable
          rows={[
            ["400", "DATABASE_UNSUPPORTED", "Unknown cfg.DatabaseType value."],
            ["501", "TRANSACTION_UNSUPPORTED", "Standalone MongoDB without the dev opt-in."],
            ["500", "DATABASE_ADAPTER_FAILED", "Wired as INTERNAL_ERROR; check server logs, not the response."],
          ]}
        />
      </Section>
    </div>
  );
}
