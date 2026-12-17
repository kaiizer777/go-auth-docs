import Link from "next/link";
import type { Metadata } from "next";
import {
  Callout,
  Code,
  EndpointTable,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "User management — go-auth",
  description:
    "Self-service profile and account lifecycle in go-auth 0.6.0: GET, PATCH, and DELETE /auth/user, email-change session revocation, credential_version bumps, transactional audit entries, and dedicated rate limits.",
};

export default function UserManagementPage() {
  return (
    <div>
      <PageHeader
        kicker="Guides · User management"
        title="Overview & Wiring"
        lede="Self-service profile and account lifecycle in go-auth 0.6.0: read or update the authenticated user's profile, change an email address with full session revocation, and delete the account behind session authentication and CSRF."
      />

      <Section title="API surface (user, full reference)">
        <p>
          Import{" "}
          <code className="font-mono text-[13px] text-emerald-300">
            github.com/kaiizer777/go-auth/user
          </code>
          . The package has one non-test file,{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            user/service.go
          </code>
          . Every exported declaration appears once below with its source
          location.
        </p>
        <Code
          lang="go"
          code={`// user/service.go:18-20
type UpdateProfileRequest struct {
	Email *string \`json:"email,omitempty"\`
}

// user/service.go:23-27
type Service interface {
	GetProfile(ctx context.Context, userID uuid.UUID) (*db.UserView, error) // :24
	UpdateProfile(ctx context.Context, userID uuid.UUID, req UpdateProfileRequest, clientIP string, userAgent string) (*db.UserView, error) // :25
	DeleteAccount(ctx context.Context, userID uuid.UUID, clientIP string, userAgent string) error // :26
}

// user/service.go:37-47
func NewService(store db.Store, auditSvc audit.Service, hookDispatcher *hooks.Dispatcher, h hooks.Hooks) (Service, error)`}
        />
        <p>
          <strong className="text-zinc-200">Sentinel errors:</strong> the
          package exports none at v0.6.0. Failures surface as{" "}
          <code>autherr</code> codes instead:
        </p>
        <KeyTable
          rows={[
            ["VALIDATION_ERROR", "user/service.go:51,65,167 · nil user ID on get, update, or delete."],
            ["INVALID_EMAIL", "user/service.go:69-71 · db.ValidateClaimableEmail rejects a malformed or unclaimable address before any transaction work."],
            ["EMAIL_ALREADY_EXISTS", "user/service.go:89 · the claimed-email path returns autherr.ErrEmailClaimed when the new address belongs to another account."],
            ["USER_NOT_FOUND / NOT_FOUND", "user/service.go:53-55,79 · propagated from the store lookup."],
            ["INTERNAL_ERROR", "user/service.go:153 · nil audit service inside the transaction."],
            ["DATABASE_ERROR", "user/service.go:39 · nil store; also propagated from store errors."],
          ]}
        />
      </Section>

      <Section title="Handler and root wiring">
        <p>
          The HTTP layer lives in{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            handler/user.go
          </code>
          ; options are threaded from{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            handler/handler.go
          </code>{" "}
          and the root{" "}
          <code className="font-mono text-[13px] text-zinc-200">
            goauth.go
          </code>
          .
        </p>
        <Code
          lang="go"
          code={`// handler/user.go
type UserHandler struct // :19
type UserOption func(*UserHandler) // :30
func WithUserConfig(cfg *config.Config) UserOption // :33
func WithUserProfileLimiters(profile ratelimit.RateLimiter) UserOption // :41
func WithUserProfileIPLimiters(profileIP ratelimit.RateLimiter) UserOption // :49
func WithUserDeleteLimiters(del ratelimit.RateLimiter) UserOption // :57
func WithUserDeleteIPLimiters(delIP ratelimit.RateLimiter) UserOption // :65
func NewUserHandler(svc user.Service, resolver *ratelimit.IPResolver, opts ...UserOption) *UserHandler // :74
func (uh *UserHandler) GetProfile(w http.ResponseWriter, r *http.Request) // :101
func (uh *UserHandler) UpdateProfile(w http.ResponseWriter, r *http.Request) // :117
func (uh *UserHandler) DeleteAccount(w http.ResponseWriter, r *http.Request) // :169`}
        />
        <KeyTable
          rows={[
            ["handler.WithUserService(us user.Service) Option", "handler/handler.go:165 · attaches the service that enables the /auth/user routes."],
            ["handler.WithProfileLimiters / WithProfileIPLimiters", "handler/handler.go:246,254 · user-tier and IP-tier limiters for PATCH /auth/user."],
            ["handler.WithDeleteLimiters / WithDeleteIPLimiters", "handler/handler.go:294,302 · user-tier and IP-tier limiters for DELETE /auth/user."],
            ["Route block", "handler/handler.go:654-658 · GET, PATCH, and DELETE /auth/user, each wrapped by sessionWrap inside the session block."],
            ["goauth.Auth.User user.Service", "goauth.go:53-54 · the service is exposed on the root Auth struct."],
            ["goauth.WithProfileRateLimiters / WithProfileIPRateLimiters", "goauth.go:229,240 · root options for the profile-update limiters."],
            ["goauth.WithDeleteRateLimiters / WithDeleteIPRateLimiters", "goauth.go:251,262 · root options for the account-deletion limiters."],
            ["Service construction", "goauth.go:488-491 · user.NewService(store, auditSvc, hookDispatcher, o.hooks)."],
          ]}
        />
      </Section>

      <Section title="Referenced domain types">
        <Code
          lang="go"
          code={`// db/models.go:35-42
type UserView struct {
	ID                uuid.UUID
	Email             string
	CredentialVersion uint32
	EmailVerified     bool
	CreatedAt         time.Time
	UpdatedAt         time.Time
}`}
        />
        <p>
          <code>UserView</code> is the secret-free projection returned by both
          profile endpoints: it has no password, hash, or token field. The
          request type is{" "}
          <code>user.UpdateProfileRequest</code> (user/service.go:18-20),
          declared in the API surface above; its only field is the optional{" "}
          <code>Email *string</code>.
        </p>
      </Section>

      <Section title="Endpoints">
        <EndpointTable
          rows={[
            ["GET", "/auth/user", "Current profile as db.UserView; Cache-Control: no-store (handler/user.go:101-114)."],
            ["PATCH", "/auth/user", "Body {\"email\":\"...\"}; strict JSON; Cache-Control: no-store (handler/user.go:117-166)."],
            ["DELETE", "/auth/user", "Deletes the account and clears the session and CSRF cookies; 200 {\"status\":\"deleted\"} (handler/user.go:169-203)."],
          ]}
        />
        <p>
          All three sit behind <code>RequireAuth</code> plus CSRF ({" "}
          <code>handler/handler.go:646-659</code>; <code>sessionWrap</code> is
          auth then CSRF at 621-623) and mount only when the session handler,
          session service, and user service exist.
        </p>
      </Section>

      <Section title="Service">
        <p>
          <code>user.NewService</code> (user/service.go:37-47) returns{" "}
          <code>(Service, error)</code> and fails with{" "}
          <code>DATABASE_ERROR</code> when the store is nil (38-40). The service
          holds the store, audit service, hook dispatcher, and hooks; there is
          no config struct. <code>Auth.User</code> exposes the constructed
          service (goauth.go:53-54), so callers can use it directly as well as
          over HTTP.
        </p>
        <Code
          lang="go"
          filename="wiring.go"
          code={`userSvc, err := user.NewService(store, auditSvc, hookDispatcher, hooks.Hooks{})
if err != nil {
	return err // DATABASE_ERROR when store is nil
}

view, err := userSvc.GetProfile(ctx, userID)
if err != nil {
	return err // USER_NOT_FOUND or NOT_FOUND from the store
}
_ = view`}
        />
      </Section>

      <Section title="Profile update">
        <p>
          <code>UpdateProfile</code> (user/service.go:60-149) normalizes and
          validates the requested address before opening a transaction, then
          performs the email change, session revocation, and audit write as one
          atomic unit.
        </p>
        <KeyTable
          rows={[
            ["100 ms response floor", "user/service.go:61-62 · timing.WaitRemaining(ctx, start, timing.Floor) on every outcome, so claimed-address probing cannot run at database speed (CHANGELOG.md:110)."],
            ["Nil user ID", "user/service.go:64-66 · VALIDATION_ERROR before any store call."],
            ["Validate before touching claims", "user/service.go:68-73 · db.ValidateClaimableEmail runs before the transaction, so a rejected address never releases the old claim (CHANGELOG.md:112)."],
            ["Handler body rules", "handler/user.go:144-159 · 1 MiB cap, DisallowUnknownFields, and trailing-data rejection; Cache-Control: no-store at 118."],
          ]}
        />
        <p>
          Inside the transaction (78-131):
        </p>
        <ol className="list-decimal space-y-2 pl-5 text-zinc-400">
          <li>
            <code>GetByIDExclusive</code> locks the user row (79).
          </li>
          <li>
            If the normalized email changed, release the old claim (84-88),
            claim the new address (89-91), delete verification tokens (94-96),
            delete password-reset tokens (97-99), delete every session
            (100-102), and set <code>EmailVerified=false</code> (103-105).
          </li>
          <li>
            Update the full row (107-110), then increment{" "}
            <code>credential_version</code> (111-118) so the full-row update
            cannot clobber the bump.
          </li>
          <li>
            Write the audit entry in the same transaction (120-129). A failed
            audit write aborts the whole update (126-128; CHANGELOG.md:132).
          </li>
        </ol>
        <p>
          After commit, the success log is emitted (136) and{" "}
          <code>OnSessionInvalidated</code> runs when the email changed
          (137-147). The handler does not clear cookies here; the deleted
          sessions simply stop authenticating.
        </p>
        <Callout variant="warning" title="An email change logs the user out everywhere">
          <p>
            Every session is deleted and <code>credential_version</code> is
            bumped inside the transaction. The PATCH itself returns 200, but the
            client&apos;s next authenticated request gets 401. Refresh the
            session or send the user back to login.
          </p>
        </Callout>
        <Code
          lang="tsx"
          filename="UpdateProfileForm.tsx"
          code={`import { useState, type FormEvent } from "react";

interface UserView {
  ID: string;
  Email: string;
  CredentialVersion: number;
  EmailVerified: boolean;
  CreatedAt: string;
  UpdatedAt: string;
}

interface ApiError {
  code: string;
  message: string;
}

export function UpdateProfileForm({
  csrfToken,
  initialEmail,
  onSessionInvalidated,
}: {
  csrfToken: string;
  initialEmail: string;
  onSessionInvalidated: () => void;
}) {
  const [email, setEmail] = useState(initialEmail);
  const [error, setError] = useState<ApiError | null>(null);
  const [saved, setSaved] = useState<UserView | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/auth/user", {
        method: "PATCH",
        credentials: "include",
        headers: {
          "Content-Type": "application/json",
          "X-CSRF-Token": csrfToken,
        },
        body: JSON.stringify({ email }),
      });
      if (!res.ok) {
        const body = (await res.json()) as Partial<ApiError>;
        setError({
          code: body.code ?? "UNKNOWN_ERROR",
          message: body.message ?? res.statusText,
        });
        return;
      }
      const view = (await res.json()) as UserView;
      setSaved(view);
      const normalized = (value: string) =>
        value.trim().toLowerCase();
      if (normalized(view.Email) !== normalized(initialEmail)) {
        // The server deleted every session and bumped
        // credential_version: refresh GET /auth/session or re-login.
        onSessionInvalidated();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <label htmlFor="email">Email</label>
      <input
        id="email"
        type="email"
        value={email}
        autoComplete="email"
        onChange={(event) => setEmail(event.target.value)}
      />
      {error && (
        <p role="alert">
          {error.code}: {error.message}
        </p>
      )}
      {saved && (
        <p>
          Saved. Email verified: {String(saved.EmailVerified)}
        </p>
      )}
      <button type="submit" disabled={busy}>
        {busy ? "Saving..." : "Save"}
      </button>
    </form>
  );
}`}
        />
      </Section>

      <Section title="Account deletion">
        <p>
          <code>DeleteAccount</code> (user/service.go:165-216) removes the user
          and all of their authentication state in one transaction, then clears
          the browser cookies in the handler.
        </p>
        <KeyTable
          rows={[
            ["Nil user ID", "user/service.go:166-168 · VALIDATION_ERROR."],
            ["Transaction", "user/service.go:171-198 · GetByIDExclusive (172), delete all sessions (176-178), release the email claim (179-183), delete the user (184-186), and write the audit entry in the same transaction (187-195)."],
            ["After commit", "user/service.go:203-214 · success log (203) and OnSessionInvalidated (204-214)."],
            ["Handler response", "handler/user.go:170,200-202 · Cache-Control: no-store, clears the session cookie and CSRF cookie, then returns 200 {\"status\":\"deleted\"}."],
          ]}
        />
        <p>
          The cookie cleanup is what makes deletion complete in the browser:
          without it the client would keep sending credentials for a user that
          no longer exists (CHANGELOG.md:56).
        </p>
      </Section>

      <Section title="Rate limits">
        <KeyTable
          rows={[
            ["Two tiers each", "Profile update and account deletion each have a per-user and a per-IP limiter, checked before any store work (handler/user.go:124-143,176-195)."],
            ["IP key", "ratelimit.IPKey(ip)."],
            ["Profile user key", "ratelimit.ProfileUserKey(uid.String()) (handler/user.go:134)."],
            ["Delete user key", "ratelimit.DeleteUserKey(uid.String()) (handler/user.go:186)."],
            ["Excess", "429 with Retry-After, written by ratelimit.WriteRateLimitError."],
            ["Sources", "CHANGELOG.md:32,44 · the same limiter pattern for session endpoints is at 50."],
          ]}
        />
        <p>
          Limiters are optional: a nil limiter leaves the endpoint unthrottled
          (handler/user.go:71-73). Wire them with the handler or root options
          listed in the wiring section.
        </p>
      </Section>

      <Section title="Audit">
        <KeyTable
          rows={[
            ["audit.user_profile_updated", "user/service.go:122 · written for every successful profile update."],
            ["audit.user_deleted", "user/service.go:189 · written for every successful account deletion."],
            ["Transactional write", "Both go through RecordTx inside the main transaction, so a failure rolls back the mutation (CHANGELOG.md:132)."],
            ["Entry contents", "User ID, event type, client IP, and user agent; Metadata is left empty."],
            ["Post-commit log", "user/service.go:136,203 · LogRecorded emits the success line only after commit."],
          ]}
        />
      </Section>

      <Section title="Errors">
        <KeyTable
          rows={[
            ["401 UNAUTHENTICATED", "No session (handler/user.go:103-107,119-123,171-175)."],
            ["400 VALIDATION_ERROR", "Bad body, bad email, or trailing data (handler/user.go:144-159; user/service.go:51,65,167)."],
            ["409 EMAIL_ALREADY_EXISTS", "New address already claimed (user/service.go:89)."],
            ["429 RATE_LIMIT_EXCEEDED", "Limiter exceeded (handler/user.go:124-143,176-195)."],
            ["404 USER_NOT_FOUND", "Store lookup misses, propagated through the store."],
            ["500 internal", "Canonical envelope with details withheld (handler/user.go:205-209)."],
          ]}
        />
        <p>
          The canonical <code>{`{"code","message"}`}</code> envelope applies to
          every error response (CHANGELOG.md:16).
        </p>
      </Section>

      <Section title="Client Integration">
        <p>
          Browser-side integration for the profile form, the session invalidation
          that follows an email change, account deletion, and error branching lives
          on a dedicated page.
        </p>
        <p>
          <Link
            href="/docs/user-management/client-integration"
            className="text-emerald-400 hover:underline"
          >
            Read Client Integration →
          </Link>
        </p>
      </Section>
    </div>
  );
}
