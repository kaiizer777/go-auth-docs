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
        <p>
          Attach dedicated limiters to the HTTP handler with functional options
          in <code>handler</code>, or implement <code>totp.Limiter</code> for
          distributed stores such as Redis.{" "}
          <code>handler.New(cfg, svc, opts...)</code> and{" "}
          <code>handler.NewAuthHandler</code> are pure assemblers returning{" "}
          <code>*handler.Handler</code> with no <code>error</code> and no{" "}
          <code>Close()</code> — callers own limiter lifecycles (calling{" "}
          <code>StartCleanup</code> / <code>Close()</code> on each limiter).
        </p>
        <KeyTable
          rows={[
            [
              "handler.WithRateLimiters(login, reset, signup)",
              "Sets combined/account limiters for login, password reset, and signup.",
            ],
            [
              "handler.WithIPRateLimiters(loginIP, resetIP, signupIP)",
              "Sets IP-scoped limiters for login, password reset, and signup.",
            ],
            [
              "handler.WithOAuthIPLimiters(oauthIP)",
              "Applies IP rate limiting to OAuth initiation and callback routes.",
            ],
            [
              "handler.WithTOTPLimiter(limiter)",
              "Accepts ratelimit.RateLimiter.",
            ],
            [
              "handler.WithResendLimiters / WithResendIPLimiters",
              "Dedicated account/IP limiters for resend-verification routes.",
            ],
            [
              "handler.WithProfileLimiters / WithProfileIPLimiters",
              "Dedicated account/IP limiters for profile updates.",
            ],
            [
              "handler.WithDeleteLimiters / WithDeleteIPLimiters",
              "Dedicated account/IP limiters for account deletion.",
            ],
            [
              "handler.WithSessionLimiters / WithSessionIPLimiters",
              "Dedicated account/IP limiters for session routes.",
            ],
            [
              "handler.WithLogoutLimiters / WithLogoutIPLimiters",
              "Dedicated account/IP limiters for the fallback logout route.",
            ],
            [
              "handler.WithPasskeyRegisterLimiters / WithPasskeyRegisterIPLimiters",
              "Dedicated account/IP limiters for passkey registration.",
            ],
            [
              "handler.WithAuditLimiters / WithAuditIPLimiters",
              "Dedicated account/IP limiters for the audit-log list route.",
            ],
            [
              "handler.WithMagicLinkLimiters(email, ip)",
              "Email and IP limiters for magic link initiation.",
            ],
          ]}
        />
        <p>
          Each family has its own budget, so traffic on one endpoint cannot
          exhaust another. Passkey login, magic-link, and OAuth two-step flows
          use separate per-step keys, so completing one step does not consume
          the next step&apos;s quota.
        </p>
        <Code
          tabs={[
            {
              label: "Handler Options",
              lang: "go",
              filename: "handler_limits.go",
              code: `h := handler.New(
    cfg,
    svc,
    handler.WithRateLimiters(loginLim, resetLim, signupLim),
    handler.WithIPRateLimiters(loginIPLim, resetIPLim, signupIPLim),
    handler.WithOAuthIPLimiters(oauthIPLim),
    handler.WithTOTPLimiter(totpLim),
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
