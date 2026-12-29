# DailyPlan

DailyPlan turns a brain dump into a time-blocked day. Capture tasks, work through them, and replan unfinished work when your day changes.

## Getting started

Use a recent Node.js version supporting TypeScript type stripping for the test runner, such as Node.js 22.18 or later.

```powershell
npm install
npm run dev
```

Open http://localhost:3000. Guest planning works locally without an AI provider or database. Enter one task per line, such as `[high] Read (45m)`. Priorities are low, medium, high and critical. Defaults are medium and 30 minutes.

## Account features

For database-backed accounts and AI generation, configure the appropriate environment variables in `.env.local`.

- `MONGODB_URI` for MongoDB
- `NEXTAUTH_SECRET` and `NEXTAUTH_URL` for authentication
- `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` for Google sign-in
- `GROQ_API_KEY` for account plan generation

Signed-in users can import local guest plans in Settings. Existing account plans are preserved when a date or time conflicts. Account generation requires the configured provider.

## Planning

- Create a plan with a date and available time window.
- Add fixed commitments with a title and start and end times. The planner schedules tasks around them in priority order.
- Start the plan and update task progress.
- Select Replan remaining to choose a resume time and mark fixed commitments. Preview changes before applying them.
- If tasks cannot fit, adjust the resume time or plan window. The preview keeps those tasks visible.
- Use History to revisit previous plans and Progress to inspect dated activity.

Guest data stays in the current browser until explicitly imported. Browser storage can be cleared by the browser or user.

## Development checks

```powershell
npm test
npm run lint -- --quiet
npm run build
```

The app uses Next.js, React, MongoDB, NextAuth and next-intl. English, French and Arabic are supported.

See [DAILYPLAN_AUDIT.md](DAILYPLAN_AUDIT.md) for the product review and proposed direction.
