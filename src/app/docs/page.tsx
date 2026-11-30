import Link from "next/link";
import { PageHeader, Section } from "@/components";
import { NAV_SECTIONS } from "@/nav";

export default function Docs() {
  return (
    <div>
      <PageHeader
        kicker="Reference"
        title="Docs"
        lede="Every go-auth V1 guide and reference in one place, grouped the same way as the sidebar."
      />
      {NAV_SECTIONS.map((section) => (
        <Section key={section.title} title={section.title}>
          <div className="grid gap-4 sm:grid-cols-2">
            {section.links
              .filter((link) => link.href !== "/docs")
              .map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="rounded-xl border border-zinc-800 bg-zinc-900/40 p-5 transition-colors hover:border-emerald-400/40 hover:bg-zinc-900/80"
                >
                  <span className="text-[15px] font-semibold text-zinc-100">
                    {link.label}
                  </span>
                </Link>
              ))}
          </div>
        </Section>
      ))}
    </div>
  );
}
