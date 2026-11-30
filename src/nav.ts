export interface NavSection {
  title: string;
  links: { href: string; label: string }[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Getting Started",
    links: [
      { href: "/docs/installation", label: "Installation" },
      { href: "/docs/getting-started", label: "Getting started" },
      { href: "/quickstart", label: "Quickstart" },
      { href: "/configuration", label: "Configuration" },
    ],
  },
  {
    title: "Concepts",
    links: [
      { href: "/docs/infra", label: "Infrastructure" },
      { href: "/docs/core-auth", label: "Core auth" },
      { href: "/docs/email", label: "Email hooks" },
      { href: "/docs/security", label: "Security baseline" },
      { href: "/docs/errors", label: "Error handling" },
    ],
  },
  {
    title: "Guides",
    links: [
      { href: "/docs/auth-flows", label: "Auth flows" },
      { href: "/docs/sessions", label: "Sessions" },
      { href: "/docs/middleware", label: "Middleware" },
      { href: "/docs/oauth", label: "OAuth: Google, GitHub, Apple" },
      { href: "/docs/oauth-extended", label: "OAuth: Microsoft, X, Facebook, Discord" },
      { href: "/docs/totp", label: "TOTP / 2FA" },
    ],
  },
  {
    title: "Reference",
    links: [
      { href: "/docs/endpoints", label: "Endpoint reference" },
      { href: "/docs/error-reference", label: "Error reference" },
      { href: "/docs/api-reference", label: "API reference" },
      { href: "/docs/database", label: "Database adapters" },
      { href: "/docs/faq", label: "FAQ" },
      { href: "/docs/testing", label: "Testing & verification" },
    ],
  },
];
