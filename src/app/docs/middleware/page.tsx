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
  title: "Middleware — go-auth",
  description:
    "RequireAuth transport binding, CSRF Double Submit middleware, SecurityHeaders, CORS allowlist, request-timeout middleware, net/http/Chi/Gin wiring order, and typed React CSRF client.",
};

export default function Middleware() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="Middleware"
        lede="RequireAuth transport binding, CSRF Double Submit protection, SecurityHeaders, strict CORS allowlists, and outermost-first router wiring."
      />

      <Section title="RequireAuth & context helpers">
        <p>
          <code>handler.RequireAuth(sessionSvc, &amp;cfg)</code> accepts a{" "}
          <code>handler.SessionGetter</code>, validates the caller&apos;s
          session, and enforces strict transport binding: cookie sessions
          authenticate via cookie only, and bearer sessions via{" "}
          <code>Authorization: Bearer &lt;token&gt;</code> only.
        </p>
        <KeyTable
          rows={[
            [
              "UserIDFromContext(ctx)",
              "Returns (uuid.UUID, bool) for the authenticated user.",
            ],
            [
              "SessionFromContext(ctx)",
              "Returns *session.Session (never exposes the raw session ID).",
            ],
            [
              "SessionIDFromContext(ctx)",
              "Returns (uuid.UUID, bool) for the session record ID (raw session tokens are never exposed in context).",
            ],
          ]}
        />
        <p>
          Context UUID helpers use <code>github.com/google/uuid</code>{" "}
          <code>uuid.UUID</code> (v1.6.0, intentionally retained as the v1
          identifier type); <code>uuid.Nil</code> is the unset sentinel.
        </p>
        <Code
          lang="go"
          filename="require_auth.go"
          code={`// Note: RequireAuth takes *config.Config (&cfg).
protected := handler.RequireAuth(sessionSvc, &cfg)(
    http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
        userID, ok := handler.UserIDFromContext(r.Context())
        if !ok {
            autherr.WriteJSON(w, autherr.ErrUnauthenticated)
            return
        }
        sess := handler.SessionFromContext(r.Context())
        sessID, _ := handler.SessionIDFromContext(r.Context())
        _ = userID
        _ = sess
        _ = sessID
    }),
)
mux.Handle("/api/profile", protected)`}
        />
        <Callout variant="security" title="Transport binding">
          <p>
            A session minted as a cookie is rejected if sent as a Bearer header,
            and a Bearer session is rejected if planted in a cookie.
          </p>
        </Callout>
      </Section>

      <Section title="CSRF Double Submit">
        <p>
          Both <code>csrf.Middleware(&amp;cfg)</code> and{" "}
          <code>csrf.PreAuthMiddleware(&amp;cfg)</code> enforce Double Submit
          Cookie validation: unsafe requests must send an{" "}
          <code>X-CSRF-Token</code> header matching the 64-hex{" "}
          <code>cfg.CSRF.CookieName</code> cookie. Safe methods (
          <code>GET</code>, <code>HEAD</code>, <code>OPTIONS</code>,{" "}
          <code>TRACE</code>) ensure the CSRF cookie exists. Unsafe requests
          reject a present <code>Origin</code> (or a <code>Referer</code>
          -derived origin when <code>Origin</code> is absent) that matches
          neither <code>AllowedOrigins</code> nor the request host (
          <code>CHANGELOG.md:80</code>).
        </p>
        <KeyTable
          rows={[
            [
              "csrf.Middleware(&cfg)",
              "Post-auth routes; skips CSRF when a valid Bearer token is used without a session cookie.",
            ],
            [
              "csrf.PreAuthMiddleware(&cfg)",
              "Login, signup, and verification routes; no bearer exemption since pre-auth never reads Authorization.",
            ],
            [
              "Ambiguous transport rejection",
              "Sending X-Auth-Type: bearer together with a session cookie is rejected with 403 CSRF_TOKEN_INVALID.",
            ],
            [
              "Auth before CSRF",
              "Protected routes authenticate before CSRF validation, so an unauthenticated request receives 401 UNAUTHENTICATED instead of 403 CSRF_TOKEN_INVALID (CHANGELOG.md:78; handler/handler.go:618-623).",
            ],
            [
              "OAuth exemption",
              "OAuth callbacks stay raw outside CSRF because providers redirect from outside the browser session.",
            ],
          ]}
        />
        <JsonDrawer
          title="403 CSRF_TOKEN_INVALID"
          status={403}
          statusLabel="Forbidden"
          data={{
            code: "CSRF_TOKEN_INVALID",
            message: "invalid or missing csrf token",
          }}
        />
      </Section>

      <Section title="SecurityHeaders & CORS">
        <p>
          <code>handler.SecurityHeaders(&amp;cfg)</code> takes{" "}
          <code>*config.Config</code> and sets{" "}
          <code>X-Content-Type-Options: nosniff</code>,{" "}
          <code>X-Frame-Options</code>, <code>Referrer-Policy</code>,{" "}
          <code>Content-Security-Policy</code>, and{" "}
          <code>Strict-Transport-Security</code> (only when TLS is active or{" "}
          <code>X-Forwarded-Proto: https</code>).
        </p>
        <p>
          <code>handler.CORS(cfg)</code> takes <code>config.Config</code> by
          value and performs strict ASCII origin matching against the configured
          allowlist. It emits <code>Vary: Origin</code>, handles{" "}
          <code>OPTIONS</code> preflight with <code>204 No Content</code>, and
          sets <code>Access-Control-Allow-Credentials: true</code> only for
          explicit allowlisted origins — never <code>*</code> with credentials.
        </p>
        <Callout variant="warning" title="Pointer vs value config signatures">
          <p>
            <code>handler.CORS(cfg)</code> accepts <code>config.Config</code> by
            value, whereas <code>handler.SecurityHeaders(&amp;cfg)</code>,{" "}
            <code>handler.RequireAuth(sessionSvc, &amp;cfg)</code>,{" "}
            <code>csrf.Middleware(&amp;cfg)</code>, and{" "}
            <code>csrf.PreAuthMiddleware(&amp;cfg)</code> accept{" "}
            <code>*config.Config</code>.
          </p>
        </Callout>
        <Callout variant="info" title="Pure-assembler handlers (v0.3.0)">
          <p>
            <code>handler.New(cfg, authSvc, opts...)</code> and{" "}
            <code>handler.NewAuthHandler(authSvc, opts...)</code> are pure
            assemblers returning <code>*handler.Handler</code> /{" "}
            <code>*handler.AuthHandler</code> with no <code>error</code> return
            and no <code>Close()</code> method — rate limiters and stores are
            caller-owned. Wire dependencies explicitly via these options:
          </p>
          <ul className="list-disc space-y-2 pl-5 text-zinc-400">
            <li>
              <code>WithPinger(handler.Pinger)</code>
            </li>
            <li>
              <code>WithTOTPService</code>
            </li>
            <li>
              <code>WithRateLimiters</code>
            </li>
            <li>
              <code>WithAuthTOTPService</code>
            </li>
            <li>
              <code>WithAuthSessionService(handler.AuthSessionService)</code>{" "}
              (<code>WithOAuthService</code> was removed).
            </li>
          </ul>
        </Callout>
      </Section>

      <Section title="Wiring order">
        <p>
          Mount outermost first: <code>SecurityHeaders(&amp;cfg)</code> wraps{" "}
          <code>CORS(cfg)</code>, which wraps your router so headers and CORS
          apply to every response (including <code>404</code> and preflight{" "}
          <code>204</code>). Apply <code>PreAuthMiddleware</code>,{" "}
          <code>Middleware</code>, and <code>RequireAuth</code> per route group,
          leaving{" "}
          <Link
            href="/docs/oauth"
            className="text-emerald-300 hover:underline"
          >
            OAuth callbacks
          </Link>{" "}
          outside CSRF. The default handler chain is{" "}
          <code>
            SecurityHeaders(&amp;cfg) → CORS(cfg) → RequestTimeout(cfg.RequestTimeout)
            → Recovery(logger) → mux
          </code>{" "}
          (<code>handler/handler.go:441-445</code>).
        </p>

        <Code
          syncKey="go-router"
          tabs={[
            {
              label: "net/http",
              lang: "go",
              filename: "main_stdlib.go",
              code: `mux := http.NewServeMux()

// Pre-auth routes: no bearer exemption.
mux.Handle("/auth/login", csrf.PreAuthMiddleware(&cfg)(loginHandler))
mux.Handle("/auth/register", csrf.PreAuthMiddleware(&cfg)(registerHandler))

// Post-auth routes: CSRF + RequireAuth transport binding.
mux.Handle("/api/", csrf.Middleware(&cfg)(handler.RequireAuth(sessionSvc, &cfg)(apiHandler)))

// OAuth callbacks stay raw outside CSRF.
mux.Handle("/auth/oauth/", oauthHandler)

// Outermost → innermost: SecurityHeaders(&cfg) → CORS(cfg) → mux
root := handler.SecurityHeaders(&cfg)(handler.CORS(cfg)(mux))
log.Fatal(http.ListenAndServe(":8080", root))`,
            },
            {
              label: "Chi",
              lang: "go",
              filename: "main_chi.go",
              code: `r := chi.NewRouter()

// Outermost → innermost global middleware.
r.Use(handler.SecurityHeaders(&cfg))
r.Use(handler.CORS(cfg))

// Pre-auth group
r.Group(func(r chi.Router) {
    r.Use(csrf.PreAuthMiddleware(&cfg))
    r.Post("/auth/login", loginHandler.ServeHTTP)
    r.Post("/auth/register", registerHandler.ServeHTTP)
})

// Protected API group
r.Group(func(r chi.Router) {
    r.Use(csrf.Middleware(&cfg))
    r.Use(handler.RequireAuth(sessionSvc, &cfg))
    r.Get("/api/profile", profileHandler.ServeHTTP)
})

// OAuth callbacks stay outside CSRF.
r.Mount("/auth/oauth", oauthHandler)`,
            },
            {
              label: "Gin",
              lang: "go",
              filename: "main_gin.go",
              code: `// Wrap net/http middleware for Gin using a thin adapter.
func adaptMiddleware(mw func(http.Handler) http.Handler) gin.HandlerFunc {
    return func(c *gin.Context) {
        var called bool
        mw(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
            called = true
            c.Request = r
            c.Next()
        })).ServeHTTP(c.Writer, c.Request)
        if !called {
            c.Abort()
        }
    }
}

r := gin.New()
r.Use(adaptMiddleware(handler.SecurityHeaders(&cfg)))
r.Use(adaptMiddleware(handler.CORS(cfg)))

preAuth := r.Group("/auth")
preAuth.Use(adaptMiddleware(csrf.PreAuthMiddleware(&cfg)))
preAuth.POST("/login", gin.WrapH(loginHandler))

api := r.Group("/api")
api.Use(adaptMiddleware(csrf.Middleware(&cfg)))
api.Use(adaptMiddleware(handler.RequireAuth(sessionSvc, &cfg)))
api.GET("/profile", gin.WrapH(profileHandler))

// OAuth callbacks stay outside CSRF.
r.Any("/auth/oauth/*path", gin.WrapH(oauthHandler))`,
            },
          ]}
        />
      </Section>

      <Section title="Request timeout">
        <p>
          <code>handler.RequestTimeout(d)</code> wraps the next handler in{" "}
          <code>http.TimeoutHandler</code>. On expiry it answers{" "}
          <code>503</code> with a fixed JSON envelope: an{" "}
          <code>autherr.Response</code> with code{" "}
          <code>INTERNAL_ERROR</code> and message{" "}
          <code>request timed out</code>, plus{" "}
          <code>Content-Type: application/json</code>. It is third in the
          default chain, after <code>CORS(cfg)</code> and before{" "}
          <code>Recovery(logger)</code>.
        </p>
        <KeyTable
          rows={[
            [
              "handler.RequestTimeout(d)",
              "Wraps the next handler in http.TimeoutHandler; on expiry writes 503 with a fixed JSON envelope (autherr.Response, code INTERNAL_ERROR, message \"request timed out\") and Content-Type: application/json.",
            ],
            [
              "Default and clamp",
              "Non-positive values normalize to config.DefaultRequestTimeout (30s); values above config.MaxRequestTimeout (60s) clamp to 60s.",
            ],
            [
              "Config validation",
              "config.Config.RequestTimeout is validated to 1s-60s; zero becomes the 30s default.",
            ],
          ]}
        />
        <Callout variant="warning" title="The deadline does not stop your handler">
          <p>
            The timeout cancels the request context and writes the 503 response,
            but it cannot forcibly stop a handler goroutine that ignores{" "}
            <code>ctx.Done()</code>. Long-running work must check the context to
            actually stop; otherwise it keeps running and consuming resources
            after the client already received the timeout response.
          </p>
        </Callout>
      </Section>

      <Section title="Typed React CSRF client">
        <p>
          In browser apps using cookie sessions, bootstrap the CSRF token via{" "}
          <code>GET /auth/csrf</code>, send <code>credentials: &quot;include&quot;</code>{" "}
          on every request, inject <code>X-CSRF-Token</code> on{" "}
          <code>POST</code>, <code>PUT</code>, <code>PATCH</code>, and{" "}
          <code>DELETE</code>, and refresh + retry once on{" "}
          <code>403 CSRF_TOKEN_INVALID</code>.
        </p>

        <Code
          lang="ts"
          filename="apiClient.ts"
          code={`export interface ApiErrorBody {
  code: string;
  message: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, body: ApiErrorBody) {
    super(body.message);
    this.name = "ApiError";
    this.status = status;
    this.code = body.code;
  }
}

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);
let cachedCsrfToken: string | null = null;

export async function bootstrapCsrfToken(forceRefresh = false): Promise<string> {
  if (cachedCsrfToken && !forceRefresh) {
    return cachedCsrfToken;
  }
  const res = await fetch("/auth/csrf", {
    method: "GET",
    credentials: "include",
  });
  if (!res.ok) {
    const err = (await res.json()) as ApiErrorBody;
    throw new ApiError(res.status, err);
  }
  const data = (await res.json()) as { csrf_token: string };
  cachedCsrfToken = data.csrf_token;
  return cachedCsrfToken;
}

export async function apiFetch<T>(
  path: string,
  init: RequestInit = {},
  retried = false,
): Promise<T> {
  const method = (init.method ?? "GET").toUpperCase();
  const headers = new Headers(init.headers);

  if (MUTATING_METHODS.has(method)) {
    const token = await bootstrapCsrfToken();
    headers.set("X-CSRF-Token", token);
    if (init.body && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
  }

  const res = await fetch(path, {
    ...init,
    method,
    credentials: "include",
    headers,
  });

  if (!res.ok) {
    const err = (await res.json()) as ApiErrorBody;
    if (
      res.status === 403 &&
      err.code === "CSRF_TOKEN_INVALID" &&
      !retried &&
      MUTATING_METHODS.has(method)
    ) {
      await bootstrapCsrfToken(true);
      return apiFetch<T>(path, init, true);
    }
    throw new ApiError(res.status, err);
  }

  if (res.status === 204) {
    return undefined as T;
  }
  return (await res.json()) as T;
}`}
        />

        <JsonDrawer
          title="GET /auth/csrf"
          status={200}
          statusLabel="OK"
          data={{
            csrf_token:
              "4a7c9e2b1d8f0365a4c2e8b0d9f1735a6c8e0b2d4f6a8c0e2b4d6f8a0c2e4b6d",
          }}
        />
      </Section>

      <Section title="Rate limiting">
        <KeyTable
          rows={[
            [
              "ratelimit.NewLimiter(window, max)",
              "Bounded in-memory limiter over a sliding window with a max request count.",
            ],
            [
              "429 + Retry-After",
              "Excess requests receive 429; Retry-After carries the wait in seconds.",
            ],
            [
              "Key helpers",
              "ratelimit.IPKey(ip), ratelimit.AccountKey(userID), ratelimit.TOTPIPKey(ip), ratelimit.TOTPUserKey(userID).",
            ],
          ]}
        />
        <Code
          lang="go"
          filename="rate_limit.go"
          code={`lim := ratelimit.NewLimiter(window, max)
ip := ratelimit.ClientIP(r) // direct connections; behind a trusted proxy use ratelimit.NewIPResolver(cfg.TrustedProxies)

// Dual-dimension check: IP and account budgets are independent.
if !lim.Allow(ratelimit.IPKey(ip)) || !lim.Allow(ratelimit.AccountKey(userID)) {
    ratelimit.WriteRateLimitError(w, lim.RetryAfter(ratelimit.IPKey(ip)))
    return
}`}
        />
      </Section>
    </div>
  );
}
