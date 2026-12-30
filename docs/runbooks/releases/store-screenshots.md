# Store Screenshots

How the App Store and Play Store screenshots in `assets/AppStore` and `assets/PlayStore` are made, so they can be
regenerated. Last run: 2026-12-29, app `2027.0.4`, Swiftarr `master` (`9a61b8d5c`).

## Screens

The same seven screens as the October 2025 App Store set, in the same order. Each is opened by deep link.

| File | Screen | Link |
| ---- | ------ | ---- |
| `01-today.png` | Today (daily theme and planner cards) | `tricordarr://home` |
| `02-forum-thread.png` | Forum thread "Tricordarr Help & Feedback" | `tricordarr://forum/<id>` |
| `03-forums.png` | Forum category "Help Desk" | `tricordarr://forums/<id>` |
| `04-seamail.png` | Seamail chat "Dinner tonight?" | `tricordarr://seamail/<id>` |
| `05-schedule.png` | Schedule | `tricordarr://events` |
| `06-lfg.png` | LFG "Board Game Meetup" | `tricordarr://lfg/<id>` |
| `07-deck-map.png` | Deck map, deck 6 | `tricordarr://map/6` |

App Store Connect only accepts these iPhone screenshot sizes: 1206×2622, 1179×2556 (and their landscape forms, which
we do not use). Earlier 1320×2868 (6.9") and 1242×2688 (6.5") sets were rejected for that slot and removed.

The old Play Store set (Dec 2023) showed an older UI and a different screen mix (Events, New Seamail, the web UI ship
map, User Profile). It is left in place; the new Play Store set uses the screens above.

## Devices

| Output directory | Device | Pixels | Store slot |
| ---------------- | ------ | ------ | ---------- |
| `assets/AppStore/iPhone_6.3in` | iPhone 17 Pro simulator ("iPhone with Dynamic Island, medium display"), iOS 26.5 | 1206×2622 | iPhone 6.3" (App Store Connect also takes 1179×2556, 6.1") |
| `assets/AppStore/iPad_13in` | iPad Pro 13-inch (M5) simulator, iOS 26.5 | 2064×2752 | iPad 13" |
| `assets/PlayStore/phone_1080x2400` | `Pixel_8_API_34` emulator, Android 14 | 1080×2400 | Phone |
| `assets/PlayStore/tablet_7in_1080x1920` | `Store_Tablet_7` emulator (custom AVD, below) | 1080×1920 (9:16, 260 dpi) | Play 7" tablet |
| `assets/PlayStore/tablet_10in_1440x2560` | `Store_Tablet_10` emulator (custom AVD, below) | 1440×2560 (9:16, 280 dpi) | Play 10" tablet |

Every set is a mix of appearances: `01-today`, `03-forums`, `05-schedule` and `07-deck-map` are dark, `02-forum-thread`,
`04-seamail` and `06-lfg` are light. `capture.sh` runs the flow once in each appearance and keeps its share
(`xcrun simctl ui <id> appearance`, `adb shell cmd uimode night`). On Android it relaunches the app after each switch,
because the system bar icons keep the colors they had at launch. All use the `Emulator` server preset, signed in as `james`. The iOS status bar is overridden to 9:41 with full
battery and signal (`xcrun simctl status_bar <id> override --time 9:41 --batteryState charged --batteryLevel 100
--wifiBars 3 --cellularBars 4 --cellularMode active`). `capture.sh` sets the Android
one through System UI demo mode. The Pixel's 20:9 aspect is a little taller than Play's 2:1 guideline; the 2023 set
(1080×2340) was too.

## Content

A fresh local Swiftarr with its own Postgres and Redis (compose project `swiftarr_storeshots`, ports 5800/6800), so the
shared dev stack is untouched. `scripts/store-screenshots/start-swiftarr.sh` sets it up:

- Ship time. The script moves the ship to a fixed-offset zone (`Etc/GMT+N`, written to the `time_zone_change` table and
  `SWIFTARR_PORT_TIMEZONE`) chosen so that it is about 1 PM there when the script runs, and shifts the stock
  `schedule.ics` events by SQL onto the current week and by the same number of hours, so each keeps its time of day.
  The cruise started yesterday. Screenshots therefore show a busy afternoon whatever the real time, with times
  labeled e.g. GMT-2.
- Daily themes are loaded from the schedule's "Theme: ..." events with the admin API
  (`POST /api/v3/admin/dailytheme/schedule/apply`), not made up. Which one is today's depends on when the script runs.
- Deck map images mirrored from beta into the built swiftarr resource bundle (`/public/ship/hal-na/`), because a stock
  checkout does not serve them and the deck map shows "Something went wrong" without them.

`scripts/store-screenshots/seed.py` then adds, through the API, as `sam`, `heidi` and `james`: three Help Desk and two General forum threads with replies, three seamail chats, and LFGs for today and the next two days, and
five of `james`'s favorited events in the next few hours (for the Today planner)
(the "Board Game Meetup" LFG is hosted by `heidi`, so `james` sees "Join this LFG"). A wide tablet shows a list beside
the open item, so the script also keeps those lists presentable: some LFGs are today, and `james` is taken out of the
stock test chat with hundreds of unread posts. It prints the four IDs the capture
flow needs.

The iPad set is portrait: App Store Connect does not accept the landscape (2752×2064) screenshots we tried, so keep
every set portrait.

Play wants tablet screenshots at 16:9 or 9:16 (each side 320–3840 px for 7", 1080–7680 px for 10"), which no stock tablet
AVD is, so the two tablet AVDs are copies of `Medium_Tablet` (API 36 Google Play tablet image) with only
`hw.lcd.width`, `hw.lcd.height` and `hw.lcd.density` changed in their `config.ini` (and `AvdId`/`avd.ini.displayname`):
the densities keep the smallest width above 600 dp, so the app treats both as tablets. Only the 10" one is wide enough in
portrait for the navigation rail; the 7" one has the bottom tabs, as a real one does. The debug APK was installed from
a phone emulator that already had the dev client (`adb pull` its `base.apk`, then `adb -s <id> install -r`).

## Running it

```bash
scripts/store-screenshots/start-swiftarr.sh        # needs Docker and a built ~/Projects/jocosocial/swiftarr
python3 scripts/store-screenshots/seed.py          # prints FORUM_ID, CATEGORY_ID, SEAMAIL_ID, LFG_ID; export them
npx expo start --dev-client --port 8089            # Metro for this checkout
# dev client installed on each device; Android: Pixel_8_API_34 started with -port 5560

scripts/store-screenshots/capture.sh ios     9A52716F-1EB7-4950-B58A-5D024A8CFD52 assets/AppStore/iPhone_6.3in
NOT_NOW_POINT="43%,57%" \
scripts/store-screenshots/capture.sh ios     69F9506F-F538-4311-9165-5C6E613785FF assets/AppStore/iPad_13in
scripts/store-screenshots/capture.sh android emulator-5560                        assets/PlayStore/phone_1080x2400
scripts/store-screenshots/capture.sh android emulator-5562                        assets/PlayStore/tablet_7in_1080x1920   # emulator -avd Store_Tablet_7 -port 5562
scripts/store-screenshots/capture.sh android emulator-5564                        assets/PlayStore/tablet_10in_1440x2560  # emulator -avd Store_Tablet_10 -port 5564
```

`capture.sh` runs two Maestro flows on the device: `__tests__/e2e/StoreAssets/Login.yaml` (the OOBE login flow, plus a
wait for iOS's "Save Password?" sheet, which on the iPad simulator is invisible to Maestro and has to be tapped by
position) and `__tests__/e2e/StoreAssets/Screenshots.yaml`, which dismisses the first-run cards and takes the seven
screenshots with `takeScreenshot`. Maestro writes them to its `--test-output-dir`, and the script copies them out.

## Notes

- Runs at any hour: only the ship's zone changes, so a late-night run gives the same afternoon scene.
- Check the emulator's font scale first (`adb -s <id> shell settings get system font_scale`). Anything but `1.0` is
  left over from other testing and makes the text too large.
- The dev client must be at least as new as the last native change, or the screenshots show old native behavior.
- The gray arc in the bottom-right corner of the iPad set is iPadOS's window resize handle.
- The simulator device IDs above are this machine's. List yours with `xcrun simctl list devices`.
- Tear down with `docker compose -p swiftarr_storeshots -f <swiftarr>/scripts/docker-compose-instance.yml down -v` and
  by stopping the `swiftarr serve` process.
