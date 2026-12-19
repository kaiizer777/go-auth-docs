import type { Metadata } from "next";
import Link from "next/link";
import {
  Callout,
  Code,
  JsonDrawer,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "Rate Limiting — go-auth",
  description:
    "In-memory sliding-window limiters, dual IP and account key isolation, handler wiring, custom totp.Limiter backends, and 429 Retry-After handling.",
};

export default function RateLimiting() {
  return (
    <div>
      <PageHeader
        kicker="Abuse Protection"
        title="Rate Limiting"
        lede="Bounded in-memory rate limiters with dual IP and account key helpers, Retry-After headers, and pluggable TOTP limiter backends."
      />

      <Section title="Limiter Lifecycle & Defaults">
        <p>
          <code>ratelimit.NewLimiter(duration, max)</code> creates an in-memory
          limiter. Non-positive arguments fall back to safe defaults:{" "}
          <code>duration &lt;= 0</code> defaults to <code>1m</code>, and{" "}
          <code>max &lt;= 0</code> defaults to <code>1</code>. Total tracked
          keys are capped at <code>defaultMaxEntries = 100000</code> (tunable
          via <code>SetMaxEntries(max)</code>).
        </p>
        <KeyTable
          rows={[
            [
              "Allow(key string) bool",
              "Checks and records an attempt. Blocked calls do NOT increment the counter.",
            ],
            [
              "Reset(key string)",
              "Clears recorded attempts for key (for example after a successful login).",
            ],
            [
              "RetryAfter(key string) time.Duration",
              "Returns remaining wait duration until the next attempt is permitted.",
            ],
            [
              "SetMaxEntries(max int)",
              "Overrides defaultMaxEntries (100000) to bound memory under key-spray attacks.",
            ],
            [
              "StartCleanup(tick, done)",
              "Starts a background goroutine that periodically calls Prune() until done is closed.",
            ],
            [
              "Prune() / Close()",
              "Prune evicts expired entries on demand; Close stops the cleanup goroutine.",
            ],
          ]}
        />
        <Code
          lang="go"
          filename="limiter_setup.go"
          code={`loginLimiter := ratelimit.NewLimiter(15*time.Minute, 10)
loginLimiter.SetMaxEntries(50_000)

done := make(chan struct{})
loginLimiter.StartCleanup(time.Minute, done)
defer func() {
    close(done)
    loginLimiter.Close()
}()`}
        />
      </Section>

      <Section title="Key Helpers & Proxy Caveats">
        <p>
          Combine per-IP and per-account keys so a single attacker cannot lock
          out an unrelated user from another network, and a distributed botnet
          cannot brute-force a single account from many IPs.
        </p>
        <KeyTable
          rows={[
            ["Key(ip, account)", 'Formats "%s|%s" for combined IP + account buckets.'],
            ["IPKey(ip)", 'Formats "ip:" + ip for per-IP limits.'],
            ["AccountKey(account)", 'Formats "account:" + account for per-account limits.'],
            ["TOTPIPKey(ip)", 'Formats "totp:ip:" + ip for TOTP IP buckets.'],
            ["TOTPUserKey(userID)", 'Formats "totp:user:" + userID for TOTP user buckets.'],
            ["ProfileUserKey(userID)", 'Formats "profile:user:" + userID for profile-update buckets.'],
            ["DeleteUserKey(userID)", 'Formats "delete:user:" + userID for account-deletion buckets.'],
            [
              "ClientIP(r *http.Request)",
              "Legacy helper: extracts the host from r.RemoteAddr, stripping port and IPv6 brackets. Prefer IPResolver behind trusted proxies (below).",
            ],
            [
              "IPResolver / NewIPResolver / NewIPResolverWithHeader",
              "Proxy-aware client-IP resolution: NewIPResolver(cfg.TrustedProxies) (plus a header-aware variant) trusts TrustedProxyHeader only from configured CIDR/IP ranges. Wired into the HTTP handler, OAuth service, CSRF, and goauth routing so X-Forwarded-For cannot be spoofed by untrusted clients.",
            ],
          ]}
        />
        <Callout variant="warning" title="ClientIP reads r.RemoteAddr only">
          <p>
            <code>ratelimit.ClientIP(r)</code> intentionally ignores{" "}
            <code>X-Forwarded-For</code> and <code>X-Real-IP</code> to prevent
            header spoofing. If your service runs behind a trusted reverse
            proxy, configure{" "}
            <code>cfg.TrustedProxies</code> (CIDR/IP allowlist) and{" "}
            <code>cfg.TrustedProxyHeader</code> and resolve client IPs with{" "}
            <code>ratelimit.NewIPResolver</code> (or{" "}
            <code>NewIPResolverWithHeader</code>), which the handler, OAuth
            service, and CSRF layers already use — never trust proxy headers
            from unlisted sources.
          </p>
        </Callout>
        <Code
          lang="go"
          code={`resolver, err := ratelimit.NewIPResolver(cfg.TrustedProxies)
if err != nil {
    log.Fatal(err) // bad CIDR/IP entry in config
}
ip := resolver.Resolve(r) // socket peer unless it is a trusted proxy`}
        />
      </Section>

      <Section title="Handler Wiring & Custom Backends">
        <p>Attach dedicated limiters through:</p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code>ratelimit.RateLimiters</code> with{" "}
            <code>goauth.WithRateLimiters(l)</code> on the root facade or{" "}
            <code>handler.WithRateLimiters(l)</code> on the standalone HTTP
            handler.
          </li>
          <li>
            <code>totp.Limiter</code> implementations for distributed stores
            such as Redis.
          </li>
          <li>
            <code>handler.New(cfg, svc, opts...)</code> and{" "}
            <code>handler.NewAuthHandler</code> as pure assemblers returning{" "}
            <code>*handler.Handler</code> with no <code>error</code> and no{" "}
            <code>Close()</code> — callers own limiter lifecycles (calling{" "}
            <code>StartCleanup</code> / <code>Close()</code> on each limiter).
          </li>
        </ul>
        <p>
          <code>ratelimit.RateLimiters</code> has 24 independent{" "}
          <code>RateLimiter</code> fields:
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            Nil-field behavior differs by layer:{" "}
            <code>goauth.WithRateLimiters</code> leaves a nil (or typed-nil)
            field on the library default limiter built from{" "}
            <code>cfg.RateLimit</code> and the feature config, while{" "}
            <code>handler.WithRateLimiters</code> leaves a nil field on an
            unthrottled endpoint.
          </li>
          <li>
            Repeated root calls compose field by field (non-nil fields
            overwrite).
          </li>
          <li>
            A second <code>handler.WithRateLimiters</code> call wholly replaces
            the first except that nil <code>Session</code> /{" "}
            <code>SessionIP</code> values keep a pre-attached{" "}
            <code>SessionHandler</code>&apos;s limiters.
          </li>
          <li>
            Custom limiters are caller-owned: <code>Auth.Close</code> does not
            close them or stop their cleanup goroutines.
          </li>
          <li>
            Give each field its own limiter instance — sharing one instance
            merges the two buckets into a single quota.
          </li>
        </ul>
        <KeyTable
          rows={[
            ["Login", "Account-tier login limiter."],
            ["LoginIP", "IP-tier login limiter."],
            ["Signup", "Account-tier signup limiter."],
            ["SignupIP", "IP-tier signup limiter."],
            ["Reset", "Account-tier password reset request limiter."],
            ["ResetIP", "IP-tier password reset request limiter."],
            ["Resend", "Account-tier resend-verification limiter."],
            ["ResendIP", "IP-tier resend-verification limiter."],
            ["Profile", "Account-tier profile update limiter."],
            ["ProfileIP", "IP-tier profile update limiter."],
            ["Delete", "Account-tier account deletion limiter."],
            ["DeleteIP", "IP-tier account deletion limiter."],
            ["Session", "Account-tier session route limiter."],
            ["SessionIP", "IP-tier session route limiter."],
            ["Logout", "Account-tier fallback logout limiter."],
            ["LogoutIP", "IP-tier fallback logout limiter."],
            ["OAuthIP", "IP-tier OAuth initiation and callback limiter."],
            ["TOTP", "TOTP verification limiter (account tier)."],
            ["MagicLink", "Email-tier magic link initiation limiter."],
            ["MagicLinkIP", "IP-tier magic link initiation limiter."],
            ["PasskeyRegister", "Account-tier passkey registration limiter."],
            ["PasskeyRegisterIP", "IP-tier passkey registration limiter."],
            ["Audit", "Account-tier audit log list limiter."],
            ["AuditIP", "IP-tier audit log list limiter."],
          ]}
        />
        <p>
          Each family has its own budget, so traffic on one endpoint cannot
          exhaust another. Passkey login, magic-link, and OAuth two-step flows
          use separate per-step keys, so completing one step does not consume
          the next step&apos;s quota.
        </p>
        <p>
          Zero-value <code>Config.RateLimit</code> windows and{" "}
          <code>CleanupTick</code> select defaults of <code>15m</code> and{" "}
          <code>5m</code> respectively; negative values fail validation with{" "}
          <code>autherr.ErrRateLimitWindowInvalid</code> (
          <code>&quot;rate limit window and cleanup tick cannot be
          negative&quot;</code>).
        </p>
        <Code
          tabs={[
            {
              label: "Root goauth.WithRateLimiters",
              lang: "go",
              filename: "root_limits.go",
              code: `// Non-nil fields replace the matching limiter; nil fields keep the
// library defaults built from cfg.RateLimit. Repeated calls compose
// field by field. Custom limiters are caller-owned (Auth.Close leaves
// them open).
auth, err := goauth.NewWithStore(store, cfg,
    goauth.WithRateLimiters(ratelimit.RateLimiters{
        Login:             ratelimit.NewLimiter(15*time.Minute, 10),
        LoginIP:           ratelimit.NewLimiter(15*time.Minute, 100),
        Signup:            ratelimit.NewLimiter(15*time.Minute, 10),
        SignupIP:          ratelimit.NewLimiter(15*time.Minute, 50),
        Reset:             ratelimit.NewLimiter(15*time.Minute, 5),
        ResetIP:           ratelimit.NewLimiter(15*time.Minute, 20),
        Resend:            ratelimit.NewLimiter(15*time.Minute, 5),
        ResendIP:          ratelimit.NewLimiter(15*time.Minute, 20),
        Profile:           ratelimit.NewLimiter(15*time.Minute, 10),
        ProfileIP:         ratelimit.NewLimiter(15*time.Minute, 50),
        Delete:            ratelimit.NewLimiter(15*time.Minute, 10),
        DeleteIP:          ratelimit.NewLimiter(15*time.Minute, 50),
        Session:           ratelimit.NewLimiter(15*time.Minute, 60),
        SessionIP:         ratelimit.NewLimiter(15*time.Minute, 300),
        Logout:            ratelimit.NewLimiter(15*time.Minute, 30),
        LogoutIP:          ratelimit.NewLimiter(15*time.Minute, 150),
        OAuthIP:           ratelimit.NewLimiter(15*time.Minute, 100),
        TOTP:              ratelimit.NewLimiter(5*time.Minute, 5),
        MagicLink:         ratelimit.NewLimiter(15*time.Minute, 5),
        MagicLinkIP:       ratelimit.NewLimiter(15*time.Minute, 20),
        PasskeyRegister:   ratelimit.NewLimiter(15*time.Minute, 10),
        PasskeyRegisterIP: ratelimit.NewLimiter(15*time.Minute, 50),
        Audit:             ratelimit.NewLimiter(15*time.Minute, 30),
        AuditIP:           ratelimit.NewLimiter(15*time.Minute, 150),
    }),
)
if err != nil {
    log.Fatal(err)
}
defer auth.Close() // does not close the custom limiters`,
            },
            {
              label: "Standalone handler.WithRateLimiters",
              lang: "go",
              filename: "handler_limits.go",
              code: `// Every field is assigned: nil fields leave that endpoint unthrottled.
// A second call wholly replaces the first, except nil Session/SessionIP
// keep a pre-attached SessionHandler's limiters.
h := handler.New(
    cfg,
    svc,
    handler.WithRateLimiters(ratelimit.RateLimiters{
        Login:       ratelimit.NewLimiter(15*time.Minute, 10),
        LoginIP:     ratelimit.NewLimiter(15*time.Minute, 100),
        Reset:       ratelimit.NewLimiter(15*time.Minute, 5),
        ResetIP:     ratelimit.NewLimiter(15*time.Minute, 20),
        Signup:      ratelimit.NewLimiter(15*time.Minute, 10),
        SignupIP:    ratelimit.NewLimiter(15*time.Minute, 50),
        OAuthIP:     ratelimit.NewLimiter(15*time.Minute, 100),
        TOTP:        ratelimit.NewLimiter(5*time.Minute, 5),
        MagicLink:   ratelimit.NewLimiter(15*time.Minute, 5),
        MagicLinkIP: ratelimit.NewLimiter(15*time.Minute, 20),
    }),
)`,
            },
            {
              label: "Custom totp.Limiter",
              lang: "go",
              filename: "redis_totp_limiter.go",
              code: `// *ratelimit.Limiter implements totp.Limiter out of the box.
// Custom distributed backends only need Allow and Reset:
type RedisTOTPLimiter struct {
    client *redis.Client
}

func (l *RedisTOTPLimiter) Allow(key string) bool {
    // Check sliding window or token bucket in Redis.
    return true
}

func (l *RedisTOTPLimiter) Reset(key string) {
    _ = l.client.Del(context.Background(), key).Err()
}`,
            },
          ]}
        />
        <Callout variant="note" title="Limiter option consolidation in v0.7.0">
          <p>
            The upstream changelog&apos;s &quot;54 rate-limiter options&quot;
            removed matches the 54 removed <code>func With*</code>{" "}
            declarations:
          </p>
          <ul className="list-disc space-y-2 pl-5 text-zinc-400">
            <li>
              18 in <code>goauth.go</code>.
            </li>
            <li>
              36 across the <code>handler</code> package: 19 in{" "}
              <code>handler/handler.go</code> plus 17 across{" "}
              <code>handler/auth.go</code> (6),{" "}
              <code>handler/session.go</code> (2),{" "}
              <code>handler/passkey.go</code> (2),{" "}
              <code>handler/user.go</code> (4),{" "}
              <code>handler/audit.go</code> (2), and{" "}
              <code>handler/magic_link.go</code> (1).
            </li>
          </ul>
          <p>The eight replacements:</p>
          <ul className="list-disc space-y-2 pl-5 text-zinc-400">
            <li>
              <code>goauth.WithRateLimiters</code>
            </li>
            <li>
              <code>handler.WithRateLimiters</code>
            </li>
            <li>
              <code>handler.WithAuthRateLimiters</code>
            </li>
            <li>
              <code>handler.WithSessionHandlerRateLimiters</code>
            </li>
            <li>
              <code>handler.WithPasskeyHandlerRateLimiters</code>
            </li>
            <li>
              <code>handler.WithUserRateLimiters</code>
            </li>
            <li>
              <code>handler.WithAuditHandlerRateLimiters</code>
            </li>
            <li>
              <code>handler.WithMagicLinkHandlerRateLimiters</code>
            </li>
          </ul>
        </Callout>
      </Section>

      <Section title="HTTP 429 Responses & Retry-After">
        <p>
          <code>ratelimit.WriteRateLimitError(w, retryAfter)</code> sets the{" "}
          <code>Retry-After</code> header (ceiling integer seconds, minimum{" "}
          <code>1</code>) and writes HTTP <code>429</code> with{" "}
          <code>RATE_LIMIT_EXCEEDED</code>, including on TOTP verification
          endpoints.
        </p>
        <div className="space-y-2">
          <JsonDrawer
            title="429 RATE_LIMIT_EXCEEDED"
            status={429}
            statusLabel="Too Many Requests"
            data={{
              code: "RATE_LIMIT_EXCEEDED",
              message: "too many requests, please try again later",
            }}
          />
        </div>
      </Section>

      <Section title="React Client: 429 Retry-After Countdown">
        <p>
          Parse <code>Retry-After</code> when a request returns{" "}
          <code>429</code>, falling back to a safe default if the header is
          absent or unparseable, and surface the structured{" "}
          <code>{`{ code, message }`}</code> error payload.
        </p>
        <Code
          lang="tsx"
          filename="login-rate-limit.tsx"
          code={`"use client";

import { useEffect, useState } from "react";

interface ApiError {
  code: string;
  message: string;
}

function isApiError(value: unknown): value is ApiError {
  if (typeof value !== "object" || value === null) return false;
  const record = value as Record<string, unknown>;
  return typeof record.code === "string" && typeof record.message === "string";
}

function parseRetryAfterSeconds(header: string | null, fallback = 30): number {
  if (!header) return fallback;
  const parsed = Number.parseInt(header, 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return parsed;
}

export function LoginWithRateLimit({ csrfToken }: { csrfToken: string }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const res = await fetch("/auth/login", {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-CSRF-Token": csrfToken,
      },
      body: JSON.stringify({ email, password }),
    });

    if (res.status === 429) {
      const waitSeconds = parseRetryAfterSeconds(res.headers.get("Retry-After"));
      setCooldown(waitSeconds);
      const payload: unknown = await res.json().catch(() => null);
      setError(
        isApiError(payload)
          ? \`\${payload.code}: retry in \${waitSeconds}s\`
          : \`Too many attempts; retry in \${waitSeconds}s\`,
      );
      return;
    }

    if (!res.ok) {
      const payload: unknown = await res.json().catch(() => null);
      setError(
        isApiError(payload)
          ? \`\${payload.code}: \${payload.message}\`
          : \`Login failed (\${res.status})\`,
      );
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        required
      />
      <button type="submit" disabled={cooldown > 0}>
        {cooldown > 0 ? \`Retry in \${cooldown}s\` : "Sign in"}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}`}
        />
        <p>
          See{" "}
          <Link href="/docs/errors" className="text-emerald-300 hover:underline">
            error handling
          </Link>{" "}
          for the full error envelope specification.
        </p>
      </Section>
    </div>
  );
}
