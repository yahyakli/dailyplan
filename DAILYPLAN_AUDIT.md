# DailyPlan revival audit

## What you built

DailyPlan turns a brain dump into a time-blocked day, then tracks execution. The roadmap describes a remake with localization, accounts, conflict handling, history, analytics, badges and rankings. Most screens exist in source. The last unchecked roadmap item is guest migration, with tests and accessibility validation also outstanding. The checked boxes do not establish that the flows work together.

## Verdict

Keep the planning concept and the multilingual work. Prioritize a reliable daily workflow: capture tasks, agree on a feasible plan, do the next task, and replan when life changes. The strongest opportunity is handling an interrupted day. A generated timetable alone has limited lasting value.

## Findings

| Priority | Evidence | Impact and recommendation |
| --- | --- | --- |
| P0 | `src/lib/types.ts` defines `planDate` and `tasks`; `ScheduleView.tsx` and `HistoryCard.tsx` read `date`, `blocks` and `overflow`. `/api/plan` returns `tasks` and `planDate`. | The main schedule can fail on undefined arrays. Establish one API response schema and normalize both guest and account responses at the boundary. Test both paths. |
| P0 | `models/Plan.ts` stores `planDate` and `tasks`; `api/plan/progress/route.ts` queries `date` and reads `plan.blocks`. `api/history` returns database documents directly. | Progress and history can fail even after a successful generation. Use plan IDs and a shared serializer. Migrate existing documents deliberately. |
| P0 | TypeScript reports missing scoring exports, missing `XPLog` import in `api/plan`, and incompatible component imports. | The current checkout does not type-check. Restore a clean install and resolve contract errors before feature development. Some missing modules and stale `.next` validators may reflect local generated files or dependency state. |
| P1 | `lib/storage.ts` creates a new timestamped entry on every save and increments the guest count. Home uses UTC for today while BrainDump computes a local date. | Updates can duplicate plans and inflate the upsell count. Use stable IDs, upsert on edits and one local-date helper. |
| P1 | History always calls the authenticated endpoint, while showing a guest notice. Progress leaves loading true for unauthenticated users. | Guest history and progress do not deliver the advertised experience. Read the local repository for guests and provide explicit empty states. |
| P1 | `/api/plan` deletes an existing plan before creating the replacement; scheduling shifts later blocks by ten minutes and only checks the end boundary. | Replacements can lose the old plan on failure, and fixed-time tasks can move. Validate all boundaries and durations, preserve fixed commitments, and commit replacements atomically where supported. |
| P1 | `ScheduleView.tsx` locks each block until the preceding one is completed or skipped. | Real days change. Allow starting any task, skipping, moving and rescheduling unfinished work. Show the next suggestion without enforcing an order. |
| P2 | `progress/page.tsx` repeats weekly data to fill a 28-day heatmap and contains hard-coded English. | The chart can misrepresent history. Use actual dated observations and translation messages. Simplify analytics to useful planning feedback. |
| P2 | Settings sends an avatar URL but profile PUT saves only the name. Settings initializes fields before session data necessarily arrives. | Preferences may appear saved without persisting. Align the form and API and hydrate fields when the session loads. |
| P2 | README describes user-provided Mistral keys; the plan route uses server-side Groq. Roadmap and README differ. | Update onboarding and operating cost expectations to reflect the chosen provider. Make generation optional when configuration is absent. |

## Page decisions

- Home and plan — make these one Today experience with a prominent next action, editable blocks and a clear unscheduled list. The separate plan route falls back to the latest local plan even when a requested date is missing.
- History — retain for finding and reusing plans. Select by stable ID and support guest records.
- Progress — replace decorative charts with estimates versus actual time and recurring reasons for rescheduling, once real data exists.
- Profile and badges — consolidate account details into settings. Defer badges until the core workflow proves useful.
- Leaderboard — remove from primary navigation for the first release. Comparing private task completion across people provides little help with planning.
- Settings and auth — retain language, theme and optional sync. Make account creation worthwhile through backup and cross-device continuity. Finish guest migration before promising it.

## Proposed product

Target students and independent workers who regularly overcommit. Offer a free, deterministic planner that accepts tasks, durations, deadlines and fixed commitments. Use AI optionally to turn messy text into editable tasks. Show why a task was deferred and let the user change the result.

Example — A student has three hours, a fixed class and five tasks. DailyPlan identifies the available windows, schedules the most important work, and leaves two tasks unscheduled. When class runs late, the user taps Replan remaining and approves the revised schedule. Completed work stays intact.

## Delivery order

1. **Restore** — install from the lockfile, regenerate Next types, fix TypeScript and lint, and run a production build. Define a single plan contract and add tests for response normalization and persistence.
2. **Make Today reliable** — stable IDs, local dates, editable tasks, explicit fixed blocks, deterministic scheduling and honest overflow. Test guest creation, reload, edit and account sync.
3. **Add recovery** — pause, skip, move and replan remaining tasks. Preserve completed blocks and fixed commitments. Add tests for short windows, overlapping events and late starts.
4. **Validate usefulness** — observe five target users planning a real day. Track time to first usable plan, accepted suggestions, successful replans and return usage with consent. Interview users about what they changed. Expand only when the workflow helps them.

## Scope and verification

This is a source-based product and implementation review. TypeScript was run and failed. Browser interaction, external provider calls and database-backed end-to-end behavior were not verified. No application code was changed. The proposed audience and features are hypotheses to validate.
