# Device Settings

One-time (per device) settings that make automated runs reliable. Apply them to each device listed in
`.fixtures/devices.local.json`, and note the original value before changing anything so it can be
restored. Never write device names or serials into this file; use `<id>` for the value from
`.fixtures/devices.local.json`.

## Android

All commands are `adb -s <id> shell ...`, run against the one device being configured.

### Stay awake

A sleeping screen makes flows fail in confusing ways (black screenshots, taps that do nothing). Raise the
screen timeout instead of relying on a wake step:

```
settings get system screen_off_timeout            # note the original (Android default is 30000)
settings put system screen_off_timeout 1800000     # 30 minutes
```

While charging, `svc power stayon true` keeps the screen on indefinitely (`svc power stayon false` undoes it).
It does nothing on battery, and it follows the charger, not the adb connection, so it is no use for a wireless
device that is not plugged in.

A flow can still start on a screen that is off or locked. `input keyevent KEYCODE_WAKEUP` wakes it without
toggling (Maestro's `pressKey: Power` toggles, and can turn the screen off). `wm dismiss-keyguard` clears the
lock screen when no PIN is set. A screenshot taken immediately after waking can be black while the display
powers on; wait a moment and take it again.

### Input method (required for typing)

Maestro's `inputText` types one key event at a time with a short pause between characters. With Gboard as the
active keyboard, that sometimes makes Gboard delete the word it is composing and re-insert it with the hyphens
turned into spaces. For example `https://my-test-server.example.dev` can arrive as
`https://my test server.example.dev`, which fails URL validation. It reproduces in plain Android fields (Settings
search), not just in the app, and typing the same text by hand on Gboard is fine. Turning off Gboard's
auto-correction does not prevent it.

Maestro ships its own input method, which does not compose text. Make it the default on the device:

```
ime list -a -s                                                  # confirm dev.mobile.maestro/.input.MaestroInputMethodService is listed
settings get secure default_input_method                        # note the original, normally the Gboard LatinIME entry
ime enable dev.mobile.maestro/.input.MaestroInputMethodService
ime set dev.mobile.maestro/.input.MaestroInputMethodService
```

Check this before every session that types, not only once per device: restarting the Maestro server reset the
default input method back to Gboard on the test device, and typed text then came out garbled again
(`settings get secure default_input_method` shows which one is active). Re-run the two commands above if it
reads Gboard.

Restore the original when the device goes back to normal use:

```
ime set com.google.android.inputmethod.latin/com.android.inputmethod.latin.LatinIME
```

While Maestro's input method is the default, there is no usable on-screen keyboard for a person. Switch back
before handing the device to someone to type on.

### Stylus handwriting

`docs/Testing.md` recommends turning off the system handwriting overlay, which can swallow the first
`inputText`:

```
settings get secure stylus_handwriting_enabled     # note the original (often unset, prints null)
settings put secure stylus_handwriting_enabled 0
```

This was applied to the test device while debugging the input problem above. It has not been confirmed that it
matters on this device. Restoring an unset value: `settings delete secure stylus_handwriting_enabled`.

### Local network permission

Android 17 requires `android.permission.ACCESS_LOCAL_NETWORK` before the app can reach a server on the local
network. Flows grant it at launch (`SetupApp.yaml`), so no device setup is needed, but expect the OOBE server
step to show an "Allow" button until it is granted.

### Port forwarding

Metro and a local Swiftarr reach a hardware device through `adb reverse`; see `docs/runbooks/testing/test-server.md`.
`adb reverse` mappings are lost when the device disconnects or adb restarts.

### Restoring everything

| Setting | Command | Original |
| ------- | ------- | -------- |
| Screen timeout | `settings put system screen_off_timeout <ms>` | usually 30000 |
| Default input method | `ime set <original>` | the Gboard `LatinIME` entry |
| Stylus handwriting | `settings delete secure stylus_handwriting_enabled` | unset |

## iOS

Nothing configured yet. Add simulator and hardware setup here as it is needed.
