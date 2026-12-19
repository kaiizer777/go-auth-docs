export type NavIconId =
  | "rocket"
  | "lock"
  | "globe"
  | "shield"
  | "database"
  | "book"
  | "flask"
  | "terminal"
  | "play"
  | "zap"
  | "sliders"
  | "git-branch"
  | "clock"
  | "mail"
  | "key"
  | "layers"
  | "alert"
  | "code"
  | "help"
  | "check";

export interface NavLink {
  href: string;
  label: string;
  blurb?: string;
  icon?: NavIconId;
}

export interface NavSection {
  title: string;
  icon?: NavIconId;
  defaultOpen?: boolean;
  links: NavLink[];
}

export const NAV_SECTIONS: NavSection[] = [
  {
    title: "Get Started",
    icon: "rocket",
    defaultOpen: true,
    links: [
      {
        href: "/docs/installation",
        label: "Installation",
        blurb: "Add the module and pin a version.",
        icon: "terminal",
      },
      {
        href: "/docs/getting-started",
        label: "Getting started",
        blurb: "First handler, first request.",
        icon: "play",
      },
      {
        href: "/docs/quickstart",
        label: "Quickstart",
        blurb: "Install, configure, mount, signup.",
        icon: "zap",
      },
      {
        href: "/docs/configuration",
        label: "Configuration",
        blurb: "Every knob on DefaultConfig.",
        icon: "sliders",
      },
      {
        href: "/docs/changelog",
        label: "Changelog",
        blurb: "v0.6.0 breaking changes and migration notes.",
        icon: "clock",
      },
    ],
  },
  {
    title: "Authentication",
    icon: "lock",
    defaultOpen: true,
    links: [
      {
        href: "/docs/auth-flows",
        label: "Auth flows",
        blurb: "Signup, verify, login, reset, step by step.",
        icon: "git-branch",
      },
      {
        href: "/docs/core-auth",
        label: "Core auth",
        blurb: "Argon2id passwords, verification tokens, and anti-enumeration.",
        icon: "lock",
      },
      {
        href: "/docs/sessions",
        label: "Sessions",
        blurb: "128-bit IDs, transports, timeouts.",
        icon: "clock",
      },
      {
        href: "/docs/email-claims",
        label: "Email & Claims",
        blurb: "Email dispatch plus claimed_emails ownership.",
        icon: "mail",
      },
      {
        href: "/docs/email",
        label: "Email hooks",
        blurb: "Verification and password-reset delivery callbacks.",
        icon: "mail",
      },
      {
        href: "/docs/user-management",
        label: "User management",
        blurb: "Self-service profile and account deletion.",
        icon: "lock",
      },
      {
        href: "/docs/user-management/client-integration",
        label: "User management: Client Integration",
        blurb: "CSRF bootstrap, React profile form, session invalidation, deletion.",
        icon: "lock",
      },
    ],
  },
  {
    title: "Passkey Authentication",
    icon: "key",
    links: [
      {
        href: "/docs/passkeys",
        label: "Overview",
        blurb: "WebAuthn registration and login ceremonies.",
        icon: "key",
      },
      {
        href: "/docs/passkeys/setup-wiring",
        label: "Setup & Wiring",
        blurb: "Configure WebAuthn, build the service, mount routes, wire limits.",
        icon: "key",
      },
      {
        href: "/docs/passkeys/client-integration",
        label: "Client Integration",
        blurb: "What the browser sends in a ceremony, and the client calls.",
        icon: "key",
      },
    ],
  },
  {
    title: "Magic Link Authentication",
    icon: "mail",
    links: [
      {
        href: "/docs/magic-links",
        label: "Overview",
        blurb: "Passwordless email login with TOTP handoff.",
        icon: "mail",
      },
      {
        href: "/docs/magic-links/setup-wiring",
        label: "Setup & Wiring",
        blurb: "Build the service: options, domain types, config, email delivery.",
        icon: "mail",
      },
      {
        href: "/docs/magic-links/landing-client-flow",
        label: "Landing & Client Flow",
        blurb: "Landing shell, fragment exchange, verify, TOTP handoff, limits.",
        icon: "mail",
      },
    ],
  },
  {
    title: "OAuth 2.0",
    icon: "globe",
    defaultOpen: true,
    links: [
      {
        href: "/docs/oauth",
        label: "Overview & Security",
        blurb: "PKCE, state defense, verified-email linking.",
        icon: "shield",
      },
      {
        href: "/docs/oauth/google",
        label: "Google",
        icon: "globe",
      },
      {
        href: "/docs/oauth/github",
        label: "GitHub",
        icon: "globe",
      },
      {
        href: "/docs/oauth/apple",
        label: "Apple",
        icon: "globe",
      },
      {
        href: "/docs/oauth/microsoft",
        label: "Microsoft Entra ID",
        icon: "globe",
      },
      {
        href: "/docs/oauth/x",
        label: "X (Twitter)",
        icon: "globe",
      },
      {
        href: "/docs/oauth/facebook",
        label: "Facebook",
        icon: "globe",
      },
      {
        href: "/docs/oauth/discord",
        label: "Discord",
        icon: "globe",
      },
    ],
  },
  {
    title: "2FA & Security",
    icon: "shield",
    links: [
      {
        href: "/docs/totp",
        label: "TOTP / 2FA Flows",
        blurb: "RFC 6238 codes and backup codes.",
        icon: "key",
      },
      {
        href: "/docs/security",
        label: "Security baseline",
        blurb: "Threat model, CSRF, rate limiting, and secret hygiene.",
        icon: "shield",
      },
      {
        href: "/docs/key-management",
        label: "Key Management & Crypto",
        blurb: "Secrets, hashing, and challenge tokens.",
        icon: "lock",
      },
      {
        href: "/docs/middleware",
        label: "Middleware & CSRF",
        blurb: "Guard handlers with RequireAuth and CSRF.",
        icon: "layers",
      },
      {
        href: "/docs/rate-limiting",
        label: "Rate Limiting",
        blurb: "Per-IP and per-route sliding windows.",
        icon: "shield",
      },
      {
        href: "/docs/hooks",
        label: "Lifecycle hooks",
        blurb: "Typed blocking and non-blocking event hooks.",
        icon: "zap",
      },
      {
        href: "/docs/hooks/reference",
        label: "Hooks: Reference",
        blurb: "Every exported declaration, dispatcher bounds, error semantics.",
        icon: "zap",
      },
      {
        href: "/docs/audit-logs",
        label: "Audit logs",
        blurb: "Security event records, listing, and paging.",
        icon: "shield",
      },
    ],
  },
  {
    title: "Databases",
    icon: "database",
    links: [
      {
        href: "/docs/database",
        label: "Storage Overview (db.Store)",
        blurb: "PostgreSQL 16, MySQL 8, MongoDB 6.",
        icon: "database",
      },
      {
        href: "/docs/database/postgres",
        label: "PostgreSQL 16+",
        icon: "database",
      },
      {
        href: "/docs/database/mysql",
        label: "MySQL 8.0+",
        icon: "database",
      },
      {
        href: "/docs/database/mongodb",
        label: "MongoDB 6.0+",
        icon: "database",
      },
      {
        href: "/docs/infra",
        label: "Infrastructure",
        blurb: "Database engines, connection pooling, and root facade.",
        icon: "layers",
      },
    ],
  },
  {
    title: "Reference",
    icon: "book",
    links: [
      {
        href: "/docs/endpoints/core",
        label: "Core & Session Endpoints",
        blurb: "Every route, method, and payload.",
        icon: "code",
      },
      {
        href: "/docs/endpoints/oauth-totp",
        label: "OAuth & TOTP Endpoints",
        blurb: "Callback, challenge, and enrollment routes.",
        icon: "code",
      },
      {
        href: "/docs/endpoints/passkeys",
        label: "Passkey Endpoints",
        blurb: "Register, list, delete, and login routes with payloads and errors.",
        icon: "code",
      },
      {
        href: "/docs/endpoints/magic-links",
        label: "Magic Link Endpoints",
        blurb: "Initiate, land, and verify routes with TOTP handoff and errors.",
        icon: "code",
      },
      {
        href: "/docs/endpoints/user",
        label: "User Endpoints",
        blurb: "GET, PATCH, and DELETE /auth/user with CSRF rules and payloads.",
        icon: "code",
      },
      {
        href: "/docs/endpoints/audit-logs",
        label: "Audit Log Endpoints",
        blurb: "GET /auth/audit-logs: query bounds, response, limits, privacy.",
        icon: "code",
      },
      {
        href: "/docs/errors",
        label: "Error handling",
        blurb: "Typed autherr codes, wire format, and safe wrapping.",
        icon: "alert",
      },
      {
        href: "/docs/error-reference",
        label: "Error Reference",
        blurb: "Every code and what triggers it.",
        icon: "alert",
      },
      {
        href: "/docs/api-reference/core",
        label: "API: Core & Config",
        blurb: "Packages, types, and functions.",
        icon: "book",
      },
      {
        href: "/docs/api-reference/identity",
        label: "API: Identity & Auth",
        blurb: "Auth, session, OAuth, TOTP, and email.",
        icon: "book",
      },
      {
        href: "/docs/api-reference/security-storage",
        label: "API: Security & Storage",
        blurb: "CSRF, rate limiting, crypto, and db.Store.",
        icon: "book",
      },
    ],
  },
  {
    title: "Guides & Testing",
    icon: "flask",
    links: [
      {
        href: "/docs/faq",
        label: "FAQ",
        blurb: "Short answers to common questions.",
        icon: "help",
      },
      {
        href: "/docs/testing",
        label: "Testing & Verification",
        blurb: "Prove the integration works.",
        icon: "check",
      },
    ],
  },
];

export interface HeaderQuickLink {
  href: string;
  label: string;
  prefixes: readonly string[];
}

// The three groups partition NAV_SECTIONS: every nav route matches exactly one.
export const HEADER_QUICK_LINKS: HeaderQuickLink[] = [
  {
    href: "/docs/getting-started",
    label: "Guides",
    prefixes: NAV_SECTIONS.filter((s) => s.title !== "Reference").flatMap((s) =>
      s.links.map((l) => l.href),
    ),
  },
  {
    href: "/docs/endpoints/core",
    label: "Endpoints",
    prefixes: ["/docs/endpoints"],
  },
  {
    href: "/docs/api-reference/core",
    label: "API",
    prefixes: ["/docs/api-reference", "/docs/errors", "/docs/error-reference"],
  },
];
