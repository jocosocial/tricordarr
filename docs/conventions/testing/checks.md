# Checks

Run these before you say work is done:

```sh
npm run typecheck
npm run lint
npm test
npm run docs:build   # if you changed a page in docs/
```

All of them must pass. If one fails and you think it isn't your doing, prove it on a clean checkout before saying so.

- **Pull requests run less than this list.** They typecheck, run the tests, lint only the changed files, check that
  generated notification files are up to date, and build the handbook if it changed.
- **Commit the lockfiles a dependency change touches.** Run `npm run deps:refresh`, then commit any change to
  `Gemfile.lock`, `package-lock.json` or `ios/Podfile.lock`. A pull request that changes dependencies fails if that
  command would still change one. Dependabot never updates `ios/Podfile.lock`, so its native updates need this by hand.
- **Use `npm run typecheck`, not `tsc`.** Plain `tsc` also reports errors in tests and dependencies, which aren't
  required to pass. Don't edit unrelated code to silence them.
- **A native change needs a clean native build.** Incremental Android builds can hide a missing method.
- **Look at UI changes in the app.** Passing checks don't show that a screen looks or behaves right. Say so if you
  couldn't.
