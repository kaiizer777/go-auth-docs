export interface NavLink {
  href: string;
  label: string;
  blurb?: string;
}

export interface NavSection {
  title: string;
  links: NavLink[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Getting Started",
    links: [
      {
        href: "/docs/installation",
        label: "Installation",
        blurb: "Add the module and pin a version.",
      },
      {
        href: "/docs/getting-started",
        label: "Getting started",
        blurb: "First handler, first request.",
      },
      {
        href: "/quickstart",
        label: "Quickstart",
        blurb: "Install, configure, mount, signup.",
      },
      {
        href: "/configuration",
        label: "Configuration",
        blurb: "Every knob on DefaultConfig.",
      },
    ],
  },
  {
    title: "Concepts",
    links: [
      {
        href: "/docs/infra",
        label: "Infrastructure",
        blurb: "net/http.ServeMux and the reference store.",
      },
      {
        href: "/docs/core-auth",
        label: "Core auth",
        blurb: "Argon2id hashing, policy, blocklist.",
      },
      {
        href: "/docs/email",
        label: "Email hooks",
        blurb: "Async verification and reset delivery.",
      },
      {
        href: "/docs/security",
        label: "Security baseline",
        blurb: "Headers, CSRF, rate limits, audit log.",
      },
      {
        href: "/docs/errors",
        label: "Error handling",
        blurb: "Typed errors and safe responses.",
      },
    ],
  },
  {
    title: "Guides",
    links: [
      {
        href: "/docs/auth-flows",
        label: "Auth flows",
        blurb: "Signup, verify, login, reset, step by step.",
      },
      {
        href: "/docs/sessions",
        label: "Sessions",
        blurb: "128-bit IDs, transports, timeouts.",
      },
      {
        href: "/docs/middleware",
        label: "Middleware",
        blurb: "Guard handlers with RequireAuth.",
      },
      {
        href: "/docs/oauth",
        label: "OAuth: Google, GitHub, Apple",
        blurb: "PKCE, state defense, verified-email linking.",
      },
      {
        href: "/docs/oauth-extended",
        label: "OAuth: Microsoft, X, Facebook, Discord",
        blurb: "Same flow, four more providers.",
      },
      {
        href: "/docs/totp",
        label: "TOTP / 2FA",
        blurb: "RFC 6238 codes and backup codes.",
      },
    ],
  },
  {
    title: "Reference",
    links: [
      {
        href: "/docs/endpoints",
        label: "Endpoint reference",
        blurb: "Every route, method, and payload.",
      },
      {
        href: "/docs/error-reference",
        label: "Error reference",
        blurb: "Every code and what triggers it.",
      },
      {
        href: "/docs/api-reference",
        label: "API reference",
        blurb: "Packages, types, and functions.",
      },
      {
        href: "/docs/database",
        label: "Database adapters",
        blurb: "PostgreSQL, MySQL 8, MongoDB 6.",
      },
      {
        href: "/docs/faq",
        label: "FAQ",
        blurb: "Short answers to common questions.",
      },
      {
        href: "/docs/testing",
        label: "Testing & verification",
        blurb: "Prove the integration works.",
      },
    ],
  },
];
