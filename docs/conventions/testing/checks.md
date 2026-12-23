# Checks

Run these before you say work is done:

```sh
npm run typecheck
npm run lint
npm test
npm run docs:build   # if you changed a page in docs/
```

All of them must pass. If one fails and you think it isn't your doing, prove it on a clean checkout before saying so.

- **Pull requests don't run the tests.** They only typecheck, lint the changed files, check that generated
  notification files are up to date, and build the handbook if it changed. A green pull request says nothing about tests.
- **Use `npm run typecheck`, not `tsc`.** Plain `tsc` also reports errors in tests and dependencies, which aren't
  required to pass. Don't edit unrelated code to silence them.
- **A native change needs a clean native build.** Incremental Android builds can hide a missing method.
- **Look at UI changes in the app.** Passing checks don't show that a screen looks or behaves right. Say so if you
  couldn't.
