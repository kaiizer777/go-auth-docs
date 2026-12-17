import Link from "next/link";

export default function NotFound() {
  return (
    <div>
      <p className="mb-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-400">
        404
      </p>
      <h1 className="max-w-2xl text-4xl font-bold leading-tight tracking-tight text-zinc-50">
        Page not found.
      </h1>
      <p className="mt-4 max-w-2xl text-[16px] leading-relaxed text-zinc-400">
        The page you are looking for does not exist or was moved. Head back to
        the docs home, or press ⌘K to search every page and heading.
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/docs/installation"
          className="rounded-md bg-emerald-400 px-4 py-2 text-sm font-semibold text-zinc-950 transition-colors hover:bg-emerald-300"
        >
          Back to docs
        </Link>
        <Link
          href="/docs/quickstart"
          className="rounded-md border border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-200 transition-colors hover:border-zinc-500 hover:text-white"
        >
          Quickstart
        </Link>
      </div>
    </div>
  );
}
