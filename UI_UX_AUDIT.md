# DailyPlan UI/UX audit

## Direction

Make the planner feel like a calm, readable daily workspace. The primary journey is capture → review schedule → return to the plan. Give the user clear expectations before generating a schedule and make time and priority easy to scan.

## Review and priorities

| Area | Finding | Recommendation |
| --- | --- | --- |
| Planner | The capture form previously lacked a clear introduction and preview of the result. | **Started:** added a descriptive heading, example timeline and responsive layout. Next, test the first-use flow with real tasks. |
| Schedule | Dense blocks compete for attention and time needs consistent alignment. | **Started:** standardized time typography. Next, emphasize the current block and distinguish fixed commitments from flexible work. |
| History | Cards need a fast way to distinguish dates and outcomes. | Use consistent date headings, completion summaries and useful empty states. |
| Progress | Charts need context to make trends actionable. | Label units and date ranges, and add plain-language summaries with accessible alternatives. |
| Settings and profile | Preferences and account actions can be difficult to scan together. | Group display, language and account settings; show save feedback near changed controls. |
| Sign-in and sign-up | Forms need predictable labels and feedback. | Keep labels visible, preserve entered values on errors and show clear next actions. |
| Badges and leaderboard | Competition can distract from the planning workflow. | Keep these secondary, explain scoring and provide meaningful empty states. |
| Pilot | A separate workflow needs a clear entry point and return path. | Explain its purpose and align spacing and headings with the planner. |
| Arabic and dark mode | Layout direction and contrast require dedicated checks. | **Started:** Arabic font and theme tokens. Verify RTL alignment, contrast and focus across every page. |

## Design system

| Role | Typeface | Use |
| --- | --- | --- |
| Body and controls | Manrope | Navigation, labels and paragraphs |
| Display | Fraunces | Major page headings |
| Monospaced | IBM Plex Mono | Times and schedule markers |
| Arabic | Noto Sans Arabic | Arabic interface text |

Warm neutral surfaces and teal accents establish the visual direction. Shared theme tokens support light and dark modes. Focus indicators and reduced-motion styles support keyboard and motion preferences. Local font packages avoid runtime font requests.

## Design references

- [Anthropic frontend-design skill](https://github.com/anthropics/skills/blob/main/skills/frontend-design/SKILL.md) informed the deliberate visual direction, typography and coherent component styling.
- [Community UI/UX designer skill](https://github.com/bouclem/skills/blob/main/SKILLS/WEB/UI/001-ui-ux-designer/SKILL.md) was reviewed as a supplementary reference for usability and accessibility.

## Implementation and verification

The first pass updates shared colors, typography, navigation, the planner capture layout and several component styles. The example timeline is illustrative. English, French and Arabic strings were added for the new interface. The production build, TypeScript and quiet lint checks passed. A browser preview confirmed the planner renders at a narrow viewport in dark mode.

## Next steps

1. Review schedule, history and progress at desktop and mobile widths, including real populated and empty states.
2. Test keyboard navigation, screen-reader labels, contrast, Arabic RTL and light mode across routes.
3. Refine secondary pages using shared components and validate with users completing a full planning cycle.

The secondary-page redesign and comprehensive accessibility testing remain open.
