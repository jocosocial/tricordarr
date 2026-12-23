# Native Code

`ios/` and `android/` are maintained by hand. Never run `npx expo prebuild`, and don't add plugins to `app.json`.

## The native module

- Anything added to `specs/NativeTricordarrModule.ts` must be implemented on both platforms. If one has nothing to do, add
  a version that logs and returns, like the ones already there.
- Do a clean Android build afterwards. An incremental build can hide a missing method.
- To run React Native's codegen, build the app. Its command line version doesn't work here.

## Opening the projects

- **Xcode:** open `ios/Tricordarr.xcworkspace`.
- **Android Studio:** open the `android` directory, not the root of the repo.

## Patches

Changes to a dependency live in `patches/`. [Dependencies](../../architecture/integrations/dependencies.md) says why each
one exists, so add yours there.

To update one, run `npx patch-package <package>`. First delete build output such as `android/build` from the package in
`node_modules`, or the patch will contain binaries.
