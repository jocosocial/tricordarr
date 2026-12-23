# Writing Docs

These rules cover the handbook, docstrings and code comments.

## Principles

1. **Describe the outcome, not the implementation.** Say what something is for and what must stay true. The code
   already shows how.
2. **Don't list what the code lists.** Describe the group, give one example if it helps, and point to the source.
   Adding an enum case should never require a doc edit.
3. **Write down what the code can't tell you.** Examples are a constraint from outside the repo, or an obvious
   approach that failed.
4. **State each fact once.** Link to it from everywhere else.
5. **Describe the present.** History belongs in git, and plans belong in issues.
6. **Lead with the rule.** Add the reason in a sentence, and only if someone would otherwise undo it.
7. **When in doubt, leave it out.** A missing doc costs a code search. A wrong one costs a bug.

To test a sentence, ask whether a routine code change would make it false. If so, cut it or make it more general.

The exception to rule 2 is a page that is itself the source of truth, such as
[Server Setup](../../runbooks/sailing/server-setup.md).

## Example

Too much. It breaks when a ship is added, and repeats what the function says:

```ts
/**
 * Switches on the ship code and returns 'Eurodam' for halEd, 'Koningsdam' for halKo,
 * 'Nieuw Amsterdam' for halNa, and 'Unknown' for anything else.
 */
```

Enough:

```ts
/** The ship's name, for display. */
```

## Where a page goes

- Pages live at `chapter/group/page.md`, and never deeper. Each chapter's index says what its groups are for.
- Aim for about seven pages in a group. Past that, split the group or merge pages.
- Don't create a group for one page unless more are coming, and never a "misc" or "notes" group.
- Link to other pages, but write source files as `src/...` in backticks. They aren't part of the site, and a dead link
  fails the build.
- Name files in lowercase with hyphens. Start each one with a `#` title, which becomes its name in the sidebar.
