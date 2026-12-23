# Building

You need Java 17 and the Node version from `engines` in `package.json`. `jenv` and `nvm` switch between versions.

To build and run on a device while developing, see [Physical Devices](../testing/physical-devices.md). To publish, see
[Releasing](releasing.md).

## Android development APK

| | EAS | Gradle |
|---|---|---|
| Command | `eas build --local --profile development --platform android --output ./build/Tricordarr-development.apk` | `npm run build-android-debug-apk` |
| Time | About 7 minutes, every time | Only rebuilds what changed |
| Result | A release build, signed with our key | A debug build, signed with this computer's key |
| Use it to | Install over a build already on a phone | Check that native code compiles |

**You can't install one over the other.** Android refuses because the signatures differ, and uninstalling first deletes the
app's data. That is why the "Build Android Development" task in VS Code uses EAS, even though it is slower.

The Gradle build is for `arm64-v8a` only. For an Intel emulator, run Gradle without the `-P` option.
