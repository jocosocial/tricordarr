# Releasing

Store builds are made with Expo Application Services (EAS). Each one is built and signed on a local Mac with
`eas build --local`, then uploaded with `eas submit`. Cloud builds work too but are not the normal path.

## Quick reference

In Claude Code, the local `/release` skill runs the whole release from the primary checkout. It checks for a clean,
up-to-date `main`, runs `npm run deps:refresh`, bumps the version (patch by default, `/release minor` etc.) and
pre-syncs the upcoming build numbers (`npm run version:sync -- --next`) in a local commit, builds and submits both
platforms in parallel (plus an internal APK), then runs `npm run version:sync` to confirm the numbers match, pushes it, tags it with the GitHub release, and reports the paths of
the built files. If a store build fails, nothing is pushed and the local bump commit is dropped. By hand:

```sh
npm run deps:refresh
npm run release:android       # build the AAB, upload to Google Play (internal track)
npm run release:android-apk   # build a signed release APK for internal use; not uploaded
npm run release:ios           # build the IPA, upload to App Store Connect (TestFlight)
```

All three run `scripts/eas-release.sh`. The AAB and IPA use the `production` profile in `eas.json`, and each is
submitted after it builds; a failed build skips the submit. The APK uses the `production-apk` profile: the same
signing key, but no build number bump, so it shares the versionCode of the latest AAB. Build it after the AAB, not
alongside it.

Files go to `build/`, named after the version: `Tricordarr-2027.0.1.aab`, `.ipa`, `.apk`. When the build is not of
that version, the short commit hash is added (`Tricordarr-2027.0.1-63981ea6.apk`, plus `-dirty` for uncommitted
changes): that is, when the tree has uncommitted changes or the version's tag already exists on another commit. A
bumped version that is not tagged yet counts as the release. Each script's last line is `Artifact: <absolute path>`.

To upload a file again without rebuilding:

```sh
eas submit -p android --profile production --path ./build/Tricordarr-<version>.aab
eas submit -p ios --profile production --path ./build/Tricordarr-<version>.ipa
```

After a release, tag it and publish a GitHub release (see [Tagging and GitHub release](#tagging-and-github-release)).

## Versioning

- Display version (`versionName` / `MARKETING_VERSION`): `<cruise year>.<minor>.<patch>`, e.g. `2027.0.0`. Change it
  with `npm run version:bump` (`scripts/set-version.js`). It sets `versionName` in `android/app/build.gradle`,
  `MARKETING_VERSION` for the app and `LocalPushExtension` in the Xcode project, and `version` in `package.json` and
  `package-lock.json`. It does not commit.

  ```sh
  npm run version:bump              # patch: 2027.0.0 -> 2027.0.1
  npm run version:bump -- minor     # 2027.0.3 -> 2027.1.0
  npm run version:bump -- major     # next cruise year: 2027.1.2 -> 2028.0.0
  npm run version:bump -- 2027.2.0  # an exact version
  ```
- Build number (`versionCode` / `CFBundleVersion`): owned by EAS. `eas.json` sets `appVersionSource: "remote"`, and
  the `production` profile sets `autoIncrement: true`. EAS keeps one counter per platform on its servers and bumps
  it before every production build. The `versionCode` in `build.gradle` and `CURRENT_PROJECT_VERSION` in the Xcode
  project are ignored by EAS builds. They are only used by the plain Gradle scripts below. To copy the EAS counters
  into them (`versionCode`, and `CURRENT_PROJECT_VERSION` for the app and `LocalPushExtension`), run
  `npm run version:sync` (`scripts/sync-build-numbers.js`) after a release. Before a release build, run
  `npm run version:sync -- --next` and commit: EAS only sets the app target's build number, so the
  `LocalPushExtension` builds with the checked-in value, and iOS rejects an extension whose `CFBundleVersion` differs
  from the app's. `/release` does both itself, in the release commit. It needs `eas-cli` logged in, and it does not
  commit.

```sh
eas build:version:get        # show the remote counters
eas build:version:set -p android   # set one (prompts for the value)
```

The two counters only move together when both platforms build. A one-platform build, or a build that fails after
the bump, puts them out of step. To line them up again, raise the lower one with `build:version:set`. Never lower a
counter below a number the store has already received: the store rejects the duplicate.

## Credentials

Everything secret lives in `credentials/` at the repo root, which is gitignored. Worktrees need their own copy but you really shouldn't be releasing from a worktree. `eas.json` (`submit.production`) points at the files there and holds the non-secret IDs.

### Signing (both platforms)

EAS stores the signing credentials on Expo's servers and downloads them for each build, local builds included.
Manage them with `eas credentials`.

- iOS: the distribution certificate, plus a provisioning profile for each target (`Tricordarr` and
  `LocalPushExtension`). EAS creates them through your Apple account on the first build.
- Android: the upload keystore. Its SHA-1 must match the upload key registered with Google Play (Play Console >
  Test and release > App integrity), or Play rejects the upload. Check it with `eas credentials -p android`.

### Google Play service account (`eas submit` for Android)

`eas submit` uses a Google Cloud service account key to call the Play API. Any Google account can create the
project; it needs no billing.

1. In the Google Cloud Console (console.cloud.google.com), create a project (or reuse one).
2. APIs & Services > Library: enable **Google Play Android Developer API**.
3. IAM & Admin > Service Accounts: create a service account. On it, Keys > Add key > Create new key > JSON. This
   downloads the key file.
4. In the Play Console, Users and permissions > Invite new users: invite the service account's email address. Give
   it access to Tricordarr with the release permissions (release to testing tracks, and to production when
   needed).
5. Put the JSON file in `credentials/` and set `submit.production.android.serviceAccountKeyPath` in `eas.json` to
   it.

`submit.production.android.track` is `internal`. Internal testing releases right after upload, with no review.
Testers must accept the internal testing opt-in link first.

### App Store Connect API key (`eas submit` for iOS)

With an API key, `eas submit` needs no Apple ID login or two-factor prompt.

1. App Store Connect > Users and Access > Integrations > App Store Connect API: generate a key with the
   **App Manager** role.
2. Download the `.p8` file. Apple only lets you download it once. Put it in `credentials/` (`AuthKey_<KEY ID>.p8`).
3. Fill in `submit.production.ios` in `eas.json`:
   - `ascApiKeyPath`: the `.p8` file.
   - `ascApiKeyId`: the key ID, shown in the key list and in the file name.
   - `ascApiKeyIssuerId`: the Issuer ID, shown at the top of the same API keys page.
   - `ascAppId`: the app's numeric Apple ID, from the app's App Information page.

The IDs are not secret on their own and are committed in `eas.json`. Only the `.p8` file is secret.

## Store requirements

- Google Play: a new foreground service type in `AndroidManifest.xml` needs a declaration in Play Console > Policy
  and programs > App content > Foreground service permissions, or uploads are rejected.
- App Store Connect: `ITSAppUsesNonExemptEncryption` is `false` in `Info.plist`, so TestFlight does not ask about
  export compliance. A build takes about 5 to 30 minutes to process after the upload. Internal testers get it then.
  External testers wait for Beta App Review on the first build of each version
  ([background](https://stackoverflow.com/questions/51022884/ios-testflight-no-build-available-for-external-testers)).

## Tagging and GitHub release

`npm run release:github` (`scripts/github-release.js`) tags HEAD with the display version from `package.json`, as a
lightweight tag, pushes the tag, and publishes a GitHub release for it on `jocosocial/tricordarr`:

```sh
npm run release:github                              # GitHub's generated notes
npm run release:github -- --notes-file <notes.md>   # your own notes, with a Full Changelog link appended
npm run release:github -- --dry-run                 # run the checks, show what it would do
```

It does nothing if the version already has a release, the working tree has uncommitted changes, HEAD is not on
`main` on GitHub, or the tag already exists on another commit. Bump the version (`npm run version:bump`), commit and
push before running it.

GitHub's generated notes only list merged pull requests and miss commits pushed directly to `main`. When those
matter, write the notes from `git log <previous tag>..HEAD` and pass them with `--notes-file`.

## Plain Gradle builds (without EAS)

`npm run build-android-aab` and `npm run build-android-apk` build release Android files straight from `android/`,
signed with the upload keystore instead of EAS credentials. They use the static `versionCode` in `build.gradle`.
They need `local.properties` at the repo root:

```bash
TRICORDARR_UPLOAD_STORE_FILE=../../Tricordarr-Upload.keystore
TRICORDARR_UPLOAD_STORE_PASSWORD=redacted
TRICORDARR_UPLOAD_KEY_ALIAS=tricordarr-upload
TRICORDARR_UPLOAD_KEY_PASSWORD=redacted
```

Put the keystore there too. Neither file is tracked, so git worktrees need their own copy of both. Without
`local.properties` these builds fail: APKs with a missing `storeFile` error, AABs with a `NullPointerException` in
`signReleaseBundle`.

Install an APK directly with:

```
adb -s device-name-here install android/app/build/outputs/apk/release/app-release.apk
```
