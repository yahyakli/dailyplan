# DailyPlan revival audit

## Product verdict

DailyPlan turns a brain dump into a time-blocked day and lets people work through the blocks. The strongest opportunity is helping people recover when a real day stops matching the schedule. Start with students and independent workers who regularly overcommit. This audience is a hypothesis to validate.

The current product has a working guest planning loop, editable blocks, progress tracking and history. The account path adds an AI provider, database persistence and rewards. The feature set is broad enough for a focused pilot. Prioritize reliability and recovery before expanding the catalogue.

## Page and section review

| Area | Current role | Recommendation |
| --- | --- | --- |
| Home / brain dump | Captures tasks, date, time window and context | Make the next action prominent. Explain the one-task-per-line format and optional duration suffix. Preserve drafts across visits. |
| Schedule / plan | Displays blocks, completion and overflow | Keep editing. Add pause, skip and replan remaining work while preserving completed blocks and fixed commitments. Explain why work did not fit. |
| History | Retrieves previous plans | Add reuse as a draft and make the selected date explicit. Verify account and guest history independently. |
| Progress | Shows completion, categories and trends | Use actual dated observations. The current heatmap repeats weekly data to fill 28 cells. Replace it with a real date series and actionable estimate feedback. |
| Badges / leaderboard | Rewards and compares activity | Keep secondary for the pilot. Test whether these features motivate the target audience before investing further. |
| Profile / settings | Account details, theme and language | Retain preferences and optional sync. Settings initializes name and avatar from the first session render, so verify hydration after session loading. |
| Authentication | Optional account access | Explain cross-device sync and make guest migration explicit before promising it. |
| Language and theme | English, French, Arabic and RTL support | Verify translated labels and layouts in each locale. Progress includes hard-coded English labels. |

## Implementation findings

1. **High — Different planning behavior.** The guest path in BrainDump calls localPlanner, which treats each line as a task, defaults to 30 minutes and inserts 10-minute gaps. Context tags are stored without affecting ordering. Signed-in generation calls the Groq-backed API. Decide which behavior is guaranteed for everyone and use a shared scheduling policy.
2. **High — Recovery is incomplete.** LocalBlockEditor validates edits within neighboring blocks. It does not provide a full replan operation for delays or newly added commitments. Add an explicit preview and confirmation of changed remaining blocks.
3. **High — Replacement can lose the prior plan on failure.** The account plan route deletes the existing plan before creating its replacement and time slots. Design a reliable replacement workflow and test failure recovery before making it central to daily use.
4. **Medium — Local persistence is date-based.** storage.ts keeps one current entry per date. The same storage helper is used after account generation. Define ownership and synchronization behavior for sign-in, edits and sign-out, and test cross-device restoration.
5. **Medium — Data contracts are only partly normalized.** planAdapter accepts tasks or blocks and planDate or date, but casts block contents without validating each field. Add representative fixtures for old records, missing fields and account responses.
6. **Medium — Documentation has drifted.** README describes user-provided Mistral keys, while the current account route uses server-side Groq. Update setup and product descriptions to match the actual paths. The old roadmap checks do not prove end-to-end behavior.
7. **Medium — Test coverage is narrow.** Five automated tests cover local planning and normalization. Expand to date boundaries, overflow, edits, replacement failures and account synchronization.

## Proposed first release

1. **Reliable Today.** Capture tasks with duration and priority, choose available time and fixed commitments, preview a feasible schedule, and show deferred tasks with reasons.
2. **Recover the day.** Let users skip, pause or move work. Replan unfinished tasks from the current time, preserving fixed and completed blocks. Preview changes before applying them.
3. **Continuity.** Restore the current plan across sessions and devices. Offer an explicit guest-to-account import with a clear choice if the date already has a plan.
4. **Validate usefulness.** Observe five target users planning a real day. Measure time to a usable plan, changes made to suggestions, successful replans and return usage with consent. Ask what they would otherwise use.

## Example

A student has a fixed class and three hours for five tasks. DailyPlan shows what fits and why two tasks are deferred. Class runs late. The student selects Replan remaining, reviews the changed blocks and keeps completed work intact.

## Verification and limits

The production build, lint with errors only, and five unit tests passed in the preceding work. A browser session verified guest creation, editing, completion, reload persistence and history. Account synchronization, live AI generation, mobile and RTL visual checks remain unverified. Lint warnings remain. This review covers product behavior and general code maintainability. The proposed features and audience still need user validation.

## Implementation update

- Added a preview-and-apply recovery flow for guest and account plans. Fixed commitments, completed work, skipped work and in-progress tasks retain their times. Account replanning also considers other reserved slots.
- Added explicit guest-plan import in Settings. Date and time conflicts leave existing account plans unchanged.
- Replaced the repeated activity heatmap with 28 dated observations. Settings now loads session details and saves the avatar field.
- Removed sequential task locking. Tasks remain identified by their original indices when displayed chronologically.
- Updated the README to describe local guest planning and the current account provider.

## Verification after implementation

Eight automated tests, lint with errors only, TypeScript and the production build passed. Chrome verified guest plan generation, fixed commitment selection, preview, apply and persistence after reload. Account import, account replanning and live AI generation still need testing with a configured database and provider. The local production server logged an authentication host configuration error during browser testing, so that session cannot establish account behavior.

## Priority scheduling update

Guest and account planning now share priority ordering, duration parsing, fixed commitments and overflow handling. The account provider can enrich matching task descriptions and categories. Chrome verified the guest capture form and generated ordering. Ten automated tests, lint, TypeScript and the production build passed. Live account generation remains unverified.

## Timing insights update

Progress now compares planned and elapsed task durations by category. Suggestions appear after three completed, timed tasks in a category. Elapsed time includes breaks. Guests use local history and accounts use recorded progress. Chrome verified a guest timing observation.

The proposed five-person pilot is documented in [PILOT_PLAN.md](PILOT_PLAN.md). It still needs real participants. Recovery currently requires all movable tasks to fit before applying. It keeps unplaced tasks visible for adjustment.
