import Link from "next/link";
import type { Metadata } from "next";
import {
  Callout,
  Code,
  KeyTable,
  PageHeader,
  Section,
} from "@/components";

export const metadata: Metadata = {
  title: "User management — go-auth",
  description:
    "Self-service profile and account lifecycle in go-auth 0.7.0: GET, PATCH, and DELETE /auth/user, email-change session revocation, credential_version bumps, transactional audit entries, and dedicated rate limits.",
};

export default function UserManagementPage() {
  return (
    <div>
      <PageHeader
        kicker="Guides · User management"
        title="Overview & Wiring"
        lede="Self-service profile and account lifecycle in go-auth 0.7.0: read or update the authenticated user's profile, change an email address with full session revocation, and delete the account behind session authentication and CSRF."
      />

      <Callout variant="info" title="Go API reference">
        <p>
          The full <code>user</code> package surface now lives in{" "}
          <Link href="/docs/api-reference/identity#user-profile-account-lifecycle">
            API: Identity &amp; Auth
          </Link>
          .
        </p>
      </Callout>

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
            ["(*goauth.Auth).UserService() user.Service", "goauth.go:744 · fail-closed accessor for the unexported userSvc field."],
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
        <p>
          <Link
            href="/docs/endpoints/user#route-summary"
            className="text-emerald-400 hover:underline"
          >
            Full endpoint reference: route summary, CSRF rules, request and
            response shapes, rate limits, and errors →
          </Link>
        </p>
      </Section>

      <Section title="Service">
        <p>
          <code>user.NewService</code> (user/service.go:37-47) returns{" "}
          <code>(Service, error)</code> and fails with{" "}
          <code>DATABASE_ERROR</code> when the store is nil (38-40). The service
          holds the store, audit service, hook dispatcher, and hooks; there is
          no config struct. <code>Auth.UserService()</code> exposes the constructed
          service (goauth.go:744), returning a fail-closed stub when unconfigured.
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
        <p>
          The React form and the session handling that follows an email change
          live on{" "}
          <Link
            href="/docs/user-management/client-integration"
            className="text-emerald-400 hover:underline"
          >
            Client Integration
          </Link>
          .
        </p>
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
          ]}
        />
        <p>
          The cookie cleanup is what makes deletion complete in the browser:
          without it the client would keep sending credentials for a user that
          no longer exists (CHANGELOG.md:56).
        </p>
      </Section>

      <Section title="Rate limits">
        <p>
          <Link
            href="/docs/endpoints/user#rate-limits"
            className="text-emerald-400 hover:underline"
          >
            Rate limits for /auth/user →
          </Link>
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

      <Callout variant="info" title="Error reference">
        <p>
          Every code this guide can return, with its HTTP status, is catalogued
          in{" "}
          <Link href="/docs/error-reference#user-management">Error Reference → User management</Link>.
        </p>
      </Callout>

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
