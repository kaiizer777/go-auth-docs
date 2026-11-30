import { Callout, Code, KeyTable, PageHeader, Section } from "@/components";

export default function Middleware() {
  return (
    <div>
      <PageHeader
        kicker="Guides"
        title="Middleware"
        lede="RequireAuth transport binding, CSRF Double Submit, security headers, and rate limiting — outermost first."
      />
      <Section title="RequireAuth">
        <Code
          lang="go"
          code={`// Enforces transport binding and injects *session.Session.\nmux.Handle("/api/profile", handler.RequireAuth(sessionSvc, cfg)(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {\n    sess := handler.SessionFromContext(r.Context()) // *session.Session, never the raw ID\n    _ = sess\n})))\n\n// Raw token comes from exactly one transport.\nrawID, err := session.ReadSessionCookie(r, cfg) // or session.ReadBearerToken(r)`}
        />
        <Callout variant="security" title="Transport binding">
          <p>
            Cookie sessions authenticate via cookie only; bearer sessions via
            header only. A session created over one transport is never accepted
            on the other.
          </p>
        </Callout>
      </Section>
      <Section title="CSRF Double Submit">
        <KeyTable
          rows={[
            ["csrf.Middleware", "Post-auth routes; skips when a non-empty Bearer token is present."],
            ["csrf.PreAuthMiddleware", "Login/signup/verify; no bearer exemption since pre-auth never reads Authorization."],
            ["Safe methods", "GET/HEAD/OPTIONS/TRACE ensure a valid 64-hex CSRF cookie exists."],
            ["Ambiguous transport", "A request carrying both a Bearer token (X-Auth-Type: bearer) and a session cookie is rejected."],
          ]}
        />
        <Code lang="go" code={`mux.Handle("/auth/login", csrf.PreAuthMiddleware(cfg)(loginHandler))\nmux.Handle("/api/", csrf.Middleware(cfg)(handler.RequireAuth(sessionSvc, cfg)(apiHandler)))`} />
      </Section>
      <Section title="Security headers">
        <p>
          Mount handler.SecurityHeaders outermost so headers apply to every
          response, including 404s and method rejections. HSTS is omitted on
          cleartext HTTP and when disabled; dial custom CSP and frame options
          through config.
        </p>
        <Code lang="go" code={`mux.Handle("/", handler.SecurityHeaders(cfg)(mux))`} />
      </Section>
      <Section title="Wiring order">
        <p>
          Outermost first: headers cover everything, CORS gates origins, then
          per-route CSRF and RequireAuth. The OAuth callback stays
          CSRF-exempt; everything else state-changing is wrapped.
        </p>
        <Code
          lang="go"
          code={`// Outermost → innermost. Mount once at startup.
root := handler.SecurityHeaders(cfg)(CORS(cfg)(mux))

// Pre-auth: no bearer exemption before a session can exist.
mux.Handle("/auth/login", csrf.PreAuthMiddleware(cfg)(loginHandler))

// Post-auth: bearer requests skip CSRF; RequireAuth enforces binding.
mux.Handle("/api/", csrf.Middleware(cfg)(handler.RequireAuth(sessionSvc, cfg)(apiHandler)))

// OAuth callbacks: CSRF-exempt (provider posts from outside the session).
mux.Handle("/auth/oauth/", handler.OAuth(cfg, svc, registry))`}
        />
      </Section>
      <Section title="Rate limiting">
        <KeyTable
          rows={[
            ["ratelimit.NewLimiter", "Token-bucket limiter over a window with a max count."],
            ["429 + Retry-After", "Excess requests get 429; Retry-After carries the wait in seconds."],
            ["TOTP budget", "Bounded by TOTP.MaxAttemptsPerWindow per window."],
          ]}
        />
        <Code lang="go" code={`lim := ratelimit.NewLimiter(window, max)\n// On excess: ratelimit.WriteRateLimitError(w, retryAfter) // 429 + Retry-After`} />
        <Code
          lang="go"
          code={`// Dual-dimension check: IP and account budgets are independent.
if !lim.Allow(ratelimit.IPKey(r)) || !lim.Allow(ratelimit.AccountKey(userID)) {
    ratelimit.WriteRateLimitError(w, retryAfter) // 429 + Retry-After; janitor prunes windows
    return
}`}
        />
      </Section>
    </div>
  );
}
