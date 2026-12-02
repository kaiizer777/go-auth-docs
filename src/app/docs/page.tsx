import Link from "next/link";
import { PageHeader, Section } from "@/components";
import { NAV_SECTIONS } from "@/nav";

export default function Docs() {
  return (
    <div>
      <PageHeader
        kicker="Overview"
        title="Docs"
        lede="Every GO-Auth guide and reference in one place, grouped the same way as the sidebar."
      />
      {NAV_SECTIONS.map((section, i) => (
        <Section key={section.title} title={section.title}>
          <p className="-mt-1 font-mono text-[11px] uppercase tracking-[0.14em] text-zinc-600">
            {String(i + 1).padStart(2, "0")} · {section.links.length} pages
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            {section.links
              .filter((link) => link.href !== "/docs")
              .map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="group rounded-xl border border-white/8 bg-gradient-to-b from-white/[0.04] to-transparent p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-colors duration-150 hover:border-emerald-400/40"
                >
                  <span className="flex items-center justify-between gap-2 text-[15px] font-semibold tracking-tight text-zinc-100">
                    {link.label}
                    <span
                      aria-hidden="true"
                      className="text-sm font-normal text-zinc-600 transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-emerald-300"
                    >
                      →
                    </span>
                  </span>
                  {link.blurb && (
                    <span className="mt-1.5 block text-sm leading-relaxed text-zinc-400">
                      {link.blurb}
                    </span>
                  )}
                </Link>
              ))}
          </div>
        </Section>
      ))}
    </div>
  );
}
