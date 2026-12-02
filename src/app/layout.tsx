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
import { DocsUIProvider } from "@/docs-ui-context";
import "./globals.css";

const HYDRATION_BOOT_SCRIPT = `(function(){try{var d=document.documentElement,s=window.localStorage;d.dataset.hydrating="true";var t=s.getItem("go-auth-docs:theme");d.dataset.theme=t==="light"?"light":"dark";var c=s.getItem("go-auth-docs:code-lang");if(c)d.dataset.codeLang=c;var db=s.getItem("go-auth-docs:code-tab:db-engine");if(db)d.dataset.dbEngine=db;var sb=s.getItem("go-auth-docs:sidebar-toggles");if(sb){var m=JSON.parse(sb);if(m&&typeof m==="object"&&!Array.isArray(m)){var css="";for(var k in m){if(Object.prototype.hasOwnProperty.call(m,k)&&typeof m[k]==="boolean"){var esc=k.replace(/\\\\/g,"\\\\\\\\").replace(/"/g,'\\\\"');var sel='html[data-hydrating="true"] [data-sidebar-section="'+esc+'"]:not([data-route-active="true"])';css+=m[k]?sel+" .sidebar-accordion-panel{grid-template-rows:1fr}"+sel+" .sidebar-chevron{rotate:90deg}":sel+" .sidebar-accordion-panel{grid-template-rows:0fr}"+sel+" .sidebar-chevron{rotate:0deg}";}}if(css){var st=document.createElement("style");st.id="go-auth-sidebar-boot";st.textContent=css;document.head.appendChild(st);}}}}catch(e){document.documentElement.dataset.hydrating="true";document.documentElement.dataset.theme="dark";}})();`;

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
    <html lang="en" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: HYDRATION_BOOT_SCRIPT }} />
      </head>
      <body className="min-h-[100dvh] bg-[#060607] font-sans text-zinc-100 antialiased">
        <DocsUIProvider>
          <div className="mx-auto flex min-h-[100dvh] max-w-[96rem]">
            <Sidebar />
            <div className="flex min-w-0 flex-1 flex-col">
              <header className="sticky top-0 z-20">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 -z-10 border-b border-white/[0.08] bg-[#09090b]/80 shadow-[0_1px_0_rgba(255,255,255,0.03)] backdrop-blur-md"
                />
                <div className="flex h-14 items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
                  <MobileNav />
                  <SiteSearch />
                  <HeaderActions />
                </div>
              </header>
              <div className="flex min-w-0 flex-1">
                <main className="min-w-0 flex-1 px-5 py-10 sm:px-8">
                  <div className="mx-auto w-full max-w-[920px]">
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
                  </div>
                </main>
                <OnThisPage />
              </div>
            </div>
          </div>
        </DocsUIProvider>
      </body>
    </html>
  );
}
