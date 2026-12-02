import type { Metadata } from "next";
import {
  Breadcrumbs,
  HeaderActions,
  MobileNav,
  OnThisPage,
  Pager,
  Sidebar,
  SiteSearch,
} from "@/chrome";
import "./globals.css";

export const metadata: Metadata = {
  title: "GO-Auth docs",
  description:
    "Dark premium reference for the GO-Auth Go authentication library.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-[100dvh] bg-[#060607] font-sans text-zinc-100 antialiased">
        <div className="mx-auto flex min-h-[100dvh] max-w-7xl">
          <Sidebar />
          <div className="flex min-w-0 flex-1 flex-col">
            <header className="sticky top-0 z-20">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 -z-10 border-b border-white/[0.08] bg-[#09090b]/80 shadow-[0_1px_0_rgba(255,255,255,0.03)] backdrop-blur-md"
              />
              <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:px-10">
                <MobileNav />
                <SiteSearch />
                <HeaderActions />
              </div>
            </header>
            <div className="flex min-w-0 flex-1">
              <main className="min-w-0 flex-1 px-5 py-10 sm:px-10">
                <Breadcrumbs />
                {children}
                <Pager />
                <footer className="mt-12 flex flex-wrap items-baseline justify-between gap-2 border-t border-white/8 pt-6 text-xs text-zinc-600">
                  <span>
                    GO-Auth docs for{" "}
                    <code className="font-mono text-zinc-500">
                      github.com/kaiizer777/go-auth
                    </code>
                  </span>
                </footer>
              </main>
              <OnThisPage />
            </div>
          </div>
        </div>
      </body>
    </html>
  );
}
