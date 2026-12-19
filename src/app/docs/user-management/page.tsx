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
func WithUserRateLimiters(l ratelimit.RateLimiters) UserOption // :42
func NewUserHandler(svc user.Service, resolver *ratelimit.IPResolver, opts ...UserOption) *UserHandler // :54
func (uh *UserHandler) GetProfile(w http.ResponseWriter, r *http.Request) // :81
func (uh *UserHandler) UpdateProfile(w http.ResponseWriter, r *http.Request) // :97
func (uh *UserHandler) DeleteAccount(w http.ResponseWriter, r *http.Request) // :149`}
        />
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              handler.WithUserService(us user.Service) Option
            </code>{" "}
            (
            <code className="font-mono text-[13px] text-zinc-200">
              handler/handler.go:157
            </code>
            ) attaches the service that enables the{" "}
            <code className="font-mono text-[13px] text-zinc-200">/auth/user</code>{" "}
            routes.
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              handler.WithRateLimiters(ratelimit.RateLimiters&#123;Profile, ProfileIP, Delete, DeleteIP&#125;)
            </code>{" "}
            (
            <code className="font-mono text-[13px] text-zinc-200">
              handler/handler.go:196
            </code>
            ) sets the Handler fields wired into{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              NewUserHandler
            </code>{" "}
            through{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              WithUserRateLimiters
            </code>{" "}
            (
            <code className="font-mono text-[13px] text-zinc-200">
              handler/handler.go:535-541
            </code>
            ) for <code className="font-mono text-[13px] text-zinc-200">PATCH</code>{" "}
            and{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              DELETE /auth/user
            </code>
            .
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              handler.WithUserRateLimiters(ratelimit.RateLimiters) UserOption
            </code>{" "}
            (
            <code className="font-mono text-[13px] text-zinc-200">
              handler/user.go:42
            </code>
            ) is a standalone{" "}
            <code className="font-mono text-[13px] text-zinc-200">UserOption</code>{" "}
            for{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              NewUserHandler
            </code>
            ; it reads only{" "}
            <code className="font-mono text-[13px] text-zinc-200">Profile</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">ProfileIP</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">Delete</code>,{" "}
            and{" "}
            <code className="font-mono text-[13px] text-zinc-200">DeleteIP</code>{" "}
            (nil fields leave the endpoint unthrottled).
          </li>
          <li>
            The route block{" "}
            <code className="font-mono text-[13px] text-zinc-200">GET</code>,{" "}
            <code className="font-mono text-[13px] text-zinc-200">PATCH</code>,{" "}
            and{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              DELETE /auth/user
            </code>{" "}
            is each wrapped by{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              sessionWrap
            </code>{" "}
            inside the session block.
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              (*goauth.Auth).UserService() user.Service
            </code>{" "}
            (
            <code className="font-mono text-[13px] text-zinc-200">
              goauth.go:744
            </code>
            ) is the fail-closed accessor for the unexported{" "}
            <code className="font-mono text-[13px] text-zinc-200">userSvc</code>{" "}
            field.
          </li>
          <li>
            <code className="font-mono text-[13px] text-zinc-200">
              goauth.WithRateLimiters(ratelimit.RateLimiters&#123;Profile, ProfileIP, Delete, DeleteIP&#125;)
            </code>{" "}
            (
            <code className="font-mono text-[13px] text-zinc-200">
              goauth.go:141
            </code>
            ) is the root option setting the profile-update and account-deletion
            limiter fields (nil fields keep the library defaults).
          </li>
          <li>
            Service construction (
            <code className="font-mono text-[13px] text-zinc-200">
              goauth.go:343-347
            </code>
            ):{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              db.AccountStore
            </code>{" "}
            is asserted (a missing bundle fails boot with{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              autherr.CodeDatabaseError
            </code>
            ), then{" "}
            <code className="font-mono text-[13px] text-zinc-200">
              user.NewService(accountStore, auditSvc, hookDispatcher, o.hooks)
            </code>
            .
          </li>
        </ul>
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
          <code>Email *string</code>. Identifiers use{" "}
          <code>github.com/google/uuid</code> <code>uuid.UUID</code> (v1.6.0,
          intentionally retained as the v1 identifier type);{" "}
          <code>uuid.Nil</code> is the unset sentinel.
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
          <code>user.NewService</code> (user/service.go:37-47) takes a{" "}
          <code>db.AccountStore</code> (Users, Sessions, VerificationTokens,
          PasswordResetTokens, ClaimedEmails, AuditLogs, Transaction) and
          returns <code>(Service, error)</code>; it fails with{" "}
          <code>INVALID_CONFIG</code> (<code>autherr.CodeInvalidConfig</code>)
          when the store is nil (38-40).
        </p>
        <ul className="list-disc space-y-2 pl-5 text-zinc-400">
          <li>
            The service holds the store, audit service, hook dispatcher, and
            hooks; there is no config struct.
          </li>
          <li>
            <code>Auth.UserService()</code> exposes the constructed service
            (goauth.go:744), returning a fail-closed stub when unconfigured.
          </li>
          <li>
            The root asserts <code>db.AccountStore</code> at boot and fails with{" "}
            <code>autherr.CodeDatabaseError</code> when the bundle is missing
            (goauth.go:343-345).
          </li>
        </ul>
        <Code
          lang="go"
          filename="wiring.go"
          code={`userSvc, err := user.NewService(store, auditSvc, hookDispatcher, hooks.Hooks{})
if err != nil {
	return err // INVALID_CONFIG when store is nil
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
