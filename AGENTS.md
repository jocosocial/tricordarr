# Tricordarr (React Native, TypeScript)

This file holds the rules for almost every task. The rest are in the handbook, in `docs/`.

## Before you start

Read the page that covers what you are about to change. Paths are under `docs/conventions/`.

| Before you change | Read |
|---|---|
| The time of an event, LFG or personal event | `concepts/time.md` |
| A query, mutation or cache reducer | `data/cache-and-state.md` |
| How the app reacts to a 401, 403 or 451, or to maintenance mode | `data/server-access.md` |
| A Swiftarr struct, API response or notification type | `data/generated-code.md` |
| A screen's wrapper, title, header or keyboard handling | `interface/screens.md` |
| A form or field | `interface/forms.md` |
| Grouped rows on a settings or detail screen | `interface/row-groups.md` |
| A menu or header button | `interface/menus.md` |
| A list, bulk action, swipeable row or pull to refresh | `interface/lists.md` |
| Anything whose size or position depends on the screen | `interface/layout.md` |
| Text sizes, badges, chips or icons beside text | `interface/text.md` |
| A card on the Today screen | `interface/today-cards.md` |
| A photo that ships with the app | `interface/card-images.md` |
| A Help screen | `interface/help.md` |
| Navigation, links or route params | `navigation/navigation.md` |
| A socket, a timer, a promise nobody awaits, or error handling | `structure/errors.md` |
| Native code, the native module or a patch | `structure/native-code.md` |
| Where a new file goes | `structure/project-layout.md` |
| A page in `docs/` | `structure/writing-docs.md` |
| A unit test | `testing/unit-tests.md` |
| A Maestro flow or `testID` | `testing/end-to-end-tests.md` |

To run a flow, read `docs/runbooks/testing/running-flows.md`. **Before you say work is done, read
`docs/conventions/testing/checks.md`.**

## Code

- NEVER disable an ESLint rule. Many messages name the page that explains the rule
- Put new code in the closest existing folder. Hooks are never loose in `src/Hooks`
- NEVER edit a `*.generated.*` file. Edit its source in `specs/` and run the script again
- Use `src/Libraries/Platform/Detection.ts` for platform checks, not `Platform.OS`
- Don't keep old behavior working unless asked. The app sails once a year, so backwards compatibility, such as a
  redirect for a link that has moved, is rarely needed

## Network

The app runs on a slow ship network that drops requests.

- **Disable every control while its write is in flight.** Otherwise a second tap creates a duplicate post. A loading icon
  doesn't block taps, so set `disabled={mutation.isPending}`. An `async` form handler must await `mutateAsync()`
- **Show a write by updating the cache, not by refetching.** The mutation hook calls the cache reducer, never the
  component

## Styles

- All styles come from `useStyles()`. Outside React, get colors from `getTheme()`
- Never pass an array to `style`. Merge into one object with `StyleSheet.create`
- Put fixed styles outside the component. Wrap styles that depend on the theme or props in `useMemo`

## Comments

- New and changed functions need a docstring. It doesn't have to list props
- Say what something is for and what must stay true, not how it works
- Don't list what the code lists. Adding a case must never require a doc edit
- Keep existing comments unless they are wrong or no longer relevant. Rewording one to satisfy lint is fine
- Put comments in the component body, not inside the returned JSX

## Commits

- Every commit an agent makes MUST end with a `Co-Authored-By` trailer naming the agent and model, e.g.
  `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Small and mechanical commits are included
- NEVER commit screenshots or recordings that show a feature or fix. Keep them out of the working tree and describe the
  result in the pull request. Images the app ships, or that a doc needs, are fine. Before pushing, check
  `git diff --name-only origin/main...HEAD` for stray media
