export function PageHeader({
  kicker,
  title,
  lede,
}: {
  kicker: string;
  title: string;
  lede: string;
}) {
  return (
    <div className="mb-8">
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-400">
        {kicker}
      </p>
      <h1 className="text-3xl font-bold tracking-tight text-zinc-50">
        {title}
      </h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-zinc-400">
        {lede}
      </p>
    </div>
  );
}

export function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mb-8">
      <h2 className="mb-3 text-lg font-semibold tracking-tight text-zinc-100">
        {title}
      </h2>
      <div className="space-y-3 text-[15px] leading-relaxed text-zinc-400">
        {children}
      </div>
    </section>
  );
}

export function Code({ code }: { code: string }) {
  return (
    <pre className="overflow-x-auto rounded-lg border border-zinc-800 bg-zinc-900/70 p-4 text-[13px] leading-relaxed text-zinc-200">
      <code>{code}</code>
    </pre>
  );
}

export function KeyTable({ rows }: { rows: [string, string][] }) {
  return (
    <div className="overflow-x-auto rounded-lg border border-zinc-800">
      <table className="w-full text-left text-sm">
        <tbody>
          {rows.map(([key, value]) => (
            <tr key={key} className="border-b border-zinc-800/70 last:border-0">
              <td className="w-56 shrink-0 px-4 py-2.5 align-top font-mono text-[13px] text-emerald-300">
                {key}
              </td>
              <td className="px-4 py-2.5 text-zinc-400">{value}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
