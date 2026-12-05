# Wea app

## What it does

Wea is WeAssist's internal pilot of the Rakazo app: people chat with AI bots that each have their own
computer, routines and approvals. It runs at `wea.weassist.io` behind Cloudflare Access (Google
sign-in, `weassist.io` and `workstackos.com` addresses). Sign-up is open behind Access (`SIGNUPS_ENABLED=true` in the box override), so only
staff addresses can reach it; messaging sign-up stays closed. The fork's brand changes are listed in `WEA-PILOT.md`.

## Why

WeAssist staff and outsourced professionals get bots that draft, schedule and follow up, and wait
for a yes before anything goes out, on a box WeAssist controls.

## How it works

- Web app `apps/web` (React, routes in `apps/web/src/App.tsx`), API `apps/api`, worker, and the
  computer supervisor `infra/sandboxes/supervisor` that starts each bot's computer.
- Android app `apps/mobile`, shipped as a direct APK from `/download`.
- Host, deploy, backups, health and rollback: weassist-infra `specs/017-wea-box/spec.md`.

## Reads and writes

- Postgres on the box (users, spaces, bots, messages, routines), the box `.env` for secrets.
- OpenRouter (key `wea-staff`, monthly hard cap) for models; boat.dev or Docker for computers.
- Email for invites and verification; the inviter's email must be verified before an invite is
  emailed, otherwise the invite link is copied and the toast says why.

## Run, check, hand over

- Tests: `pnpm exec vitest run <test files>` for the changed code (push gate `tests-on-push`).
- Deploy: weassist-infra spec 017 (image from the tip of `main`, `.env` and `pg_dump` backup first,
  read back `GIT_SHA`).
- Live walk: every row below, in a real browser tab as a `[TEST]` user, results and screenshots in
  `A:/logs/receipts/<date>-wea-journeys/`.

## Journeys

| # | Journey | User and entry point | Device or visit | Failure and the path back | Walked by |
|---|---------|----------------------|-----------------|---------------------------|-----------|
| J1 | Reach the site | Anyone, `wea.weassist.io` | New device, cleared browser | Outside address: Access refuses; Support link on sign-in | Live walk, `curl -I /sign-up` 302 to Access |
| J2 | Sign up | Staff address past Access, `/sign-up/email` | New device | New account lands in onboarding; Account menu > Delete account removes it | Live walk, `Auth.test.tsx` |
| J3 | Sign in | Member, `/sign-in` | Return visit | Wrong password: error, **Forgot password** | Live walk, `Auth.test.tsx` |
| J4 | Open a saved app link signed out | Member, `/app/<bot>` from a bookmark or message | Cleared browser | Sent to sign-in, then back to that same page | `sign-in-next.test.ts`, live walk |
| J5 | Reset password | Member, `/forgot-password` then email link `/reset-password` | Any | Expired link: request a new one | `Auth.test.tsx` |
| J6 | Verify email | New member, verification email | Any | Not verified: app works, email invites copy a link instead | Live walk |
| J7 | Onboarding | New member, `/onboarding` | First visit | Model step can be skipped; resume at `/onboarding/model` | `Onboarding.test.tsx` |
| J8 | Chat with a bot | Member, `/app/<bot>` | Desktop and narrow screen | Bot error shows in the chat with a retry | Live walk |
| J9 | Spaces | Member, **Create > New private space**, space actions menu | Desktop | Name required; settings from the actions menu | Live walk |
| J10 | Invite by email or link | Admin, space settings > Members or Settings > Organization > Invite people | Desktop | Unverified inviter or daily limit: toast says why and copies the link | `SpaceMembersSettings.test.tsx`, `OrganizationSettingsPanel.test.tsx`, live walk |
| J11 | Accept an invite | Invitee, `/invite/<token>` or `/join/<id>` | New device | Signed out: sign-in or new account returns to the invite | `Invite.test.tsx`, `sign-in-next.test.ts` |
| J12 | Members and roles | Admin, Settings > Organization | Desktop | Last admin cannot be removed | `OrganizationSettingsPanel.test.tsx` |
| J13 | Bots | Member, **Create > New bot / Templates**, bot panel | Desktop and narrow | Name kept on reload | Live walk |
| J14 | Group chats | Member, **Create > New group chat** | Desktop | Fewer than 2 bots: Create stays off | Live walk |
| J15 | Models | Member, Settings > Models, bot panel **Model** | Desktop | No own provider: picker offers **Connect** | `ModelRoleSettings.test.tsx`, live walk |
| J16 | Approvals | Member, Settings > Approvals, cards in chat | Desktop and Android | Declined action is not run | Live walk |
| J17 | Computer wake, use, view | Member, bot panel **Computer > Wake / Open** | Desktop | Server or space full: plain message ("All computers on this server are in use right now. Yours starts when another stops, usually within a few minutes. Please try again then.") on Wake and in chat; the computer stays asleep, never "error" or "Recover" | `computer-loopback.test.ts`, `docker-sandbox.test.ts`, live walk |
| J18 | Routines | Member, bot panel **New routine** or ask in chat | Desktop | Bad schedule: inline error | Live walk |
| J19 | Usage and limits | Member, Settings > Usage | Desktop | Over a cap: 429 with a clear message | Live walk |
| J20 | Settings | Member, account menu > Settings | Return visit | Each change survives a reload | Live walk |
| J21 | Connect apps | Member, **Connect apps**, `/integrations/setup` | Another device | Signed out: sign-in returns to setup | `sign-in-next.test.ts` |
| J22 | Artifacts and shared pages | Member, account menu > Artifacts; anyone with `/p/<token>` | Signed out for shared pages | Bad token: not-found page | `SharedPage.test.tsx` |
| J23 | Get the apps | Member, account menu > **Get the mobile app**, `/download` | Desktop and phone | Links are public GitHub release files | Live walk |
| J24 | Android app | Member, Wea APK `io.weassist.wea` | Phone, first install | Unknown-sources prompt explained on `/download` | Manual phone walk |
| J25 | Support and licences | Member, account menu > Support; Settings > General > licences | Any | Mail to tools@weassist.io | Live walk |
| J26 | Unknown page | Anyone, any unknown URL | Any | Not-found page with a way home | Live walk |
| J27 | Log out | Member, account menu > **Log out** | Any | Back to sign-in | `sign-out.test.tsx`, live walk |

## Quality bar

Register row B19, ISO/IEC 25010:2023 product quality model. Baselines are facts read in the 2026-12-05 live walk (`A:/logs/receipts/2026-12-05-wea-journeys/results.md`); this spec covers the Wea fork's behaviour on the WeAssist box, the app itself is the upstream Rakazo.

| Aspect | Metric | Research | Baseline (2026-12-05) | Alternatives | Floor | Gate step |
| --- | --- | --- | --- | --- | --- | --- |
| Functional suitability | Every journey row passes in a real tab | [ISO/IEC 25010](https://www.iso.org/standard/78176.html) | 6 of 8 re-walk rows pass; the failures are listed in the results file | Unit tests only (rejected, miss UI faults) | No FAIL left unexplained | Live walk, results file |
| Performance efficiency | Computer starts stay under the box cap | [Google SRE book, handling overload](https://sre.google/sre-book/handling-overload/) | `SANDBOX_MAX_COMPUTERS_TOTAL=2`; a third start gets 429 | No cap (rejected, the box can choke) | Cap read back after each deploy | Supervisor log, `printenv` |
| Compatibility | Same image on web, desktop and Android apps | [Cloudflare Access bypass paths](https://developers.cloudflare.com/cloudflare-one/policies/access/app-paths/) | `/api/*`, `/rpc/*`, `/novnc/session/*` reach the app | Separate API host (not needed) | `/` still behind Access | `curl -I` |
| Interaction capability | A full server says so in plain words on Wake and in chat | [NN/g error message guidelines](https://www.nngroup.com/articles/error-message-guidelines/) | Plain text from `plainComputerLimitMessage`; computer stays asleep | Raw supervisor text (rejected) | No "failed to boot" for a full server | `run-error.test.ts`, live walk |
| Reliability | A full server never marks a computer as broken | [Google SRE book, handling overload](https://sre.google/sre-book/handling-overload/) | Limit start restores `stopped` or `suspended`, not `error` | Retry until the cap clears (rejected, hides the reason) | No Recover prompt for a full server | `computer-lifecycle.test.ts` |
| Security | Sign-up and app stay behind Access | [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) | `/sign-up` answers 302 to Access | Open sign-up (rejected) | 302 after each deploy | `curl -I` |
| Maintainability | Fork changes stay small over upstream | [Google engineering practices, small changes](https://google.github.io/eng-practices/review/developer/small-cls.html) | One commit per fix, spec row changed with the code | Large fork rewrites (rejected) | Spec changes with code | Spec sync hook |
| Flexibility | Deploy and roll back by image tag | [Docker Compose docs](https://docs.docker.com/compose/) | Tag in `/srv/wea/.env`, backup before each swap | Build on the box (rejected, disk too small) | Backup proven before a swap | weassist-infra spec 017 |
| Safety | A test never touches real users | [NIST SP 800-34](https://csrc.nist.gov/pubs/sp/800/34/r1/upd1/final) | `[TEST]` users and bots, removed after | Real accounts (rejected) | Test data removed | Results file |
| Business outcome | Staff can sign in and chat with a bot | [Google SRE book, monitoring](https://sre.google/sre-book/monitoring-distributed-systems/) | Sign-in, bot chat, viewer all pass | n/a | Walk passes after each deploy | Live walk |
| Cost | No usage-billed provider, fixed box price | [AWS Well-Architected cost pillar](https://docs.aws.amazon.com/wellarchitected/latest/cost-optimization-pillar/welcome.html) | Docker computers on one CX23 | boat.dev (declined by Mark) | No paid add-on without Mark's yes | Hetzner listing |
