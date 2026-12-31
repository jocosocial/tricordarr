# Server Setup

Tricordarr needs files that Swiftarr doesn't provide. Someone has to put them on each server, and nothing warns you
when they are missing.

## Required files

Paths are relative to the server's public directory, which is served at `/public/`.

| File | Used for | If it's missing |
|---|---|---|
| `clients/tricordarr.json` | App configuration | No update prompts, no dining menus and the app's default ship |
| `ship/<ship code>/ship.json` | Deck map index and search | Deck maps don't load |
| `ship/<ship code>/deck*.png` | Deck map images | Those decks show no map |
| The Android release APK | Installing without internet access | The sideload link in the forum is broken |

## Where they go

- **Production:** `public/` in the `twitarr-prod` repo. It replaces Swiftarr's own public directory, so a file missing
  there has no fallback.
- **Local Swiftarr:** `Sources/swiftarr/Resources/Assets/public/`. The `tricordarr.json` there is a sample and may be
  out of date.

## tricordarr.json

```json
{
  "apiVersion": "v1",
  "kind": "SwiftarrClientConfig",
  "metadata": {"name": "tricordarr"},
  "spec": {
    "latestVersion": "2027.0.4",
    "shipCode": "hal-ed",
    "menuContentBaseUrl": "https://navigator.hollandamerica.com/anchor/api"
  }
}
```

- `latestVersion` prompts anyone on an older version to update. Raise it only once that version is in both stores. If
  it isn't a valid version number, the app ignores the whole file.
- `shipCode` picks the ship's deck maps and dining menus, and must be one of the codes in `src/Enums/ShipCode.ts`.
  Without it, or with a code the app doesn't know, the app keeps the ship it had, which to begin with is its built-in
  default.
- `menuContentBaseUrl` turns on dining menus. The value depends on whether the server is on the ship or on shore. See
  [Dining Menus](../../architecture/integrations/dining-menus.md).

Cruise dates and time zones don't go here. They come from Swiftarr's own settings.

## Dates and time zones

Set these in Swiftarr for each sailing. Its samples are left over from an earlier cruise, so don't rely on them.

- `SWIFTARR_START_DATE` is embarkation day.
- `SWIFTARR_PORT_TIMEZONE` is the departure port's zone, and must match the zone of the Sched site.
- The time zone change table holds this sailing's rows only. The first is the port zone, starting on or before
  embarkation. The last is the zone the ship ends in, and stays in force afterwards.

Swiftarr logs a warning for some mistakes here when it loads the table. Check its log.

## Deck maps

Copy the ship's whole output directory from [map-extractor](https://github.com/jocosocial/map-extractor). The directory
name must match the ship code the app uses, which is not always Holland America's own code. Eurodam is `hal-ed` here
and `eu` in their menu system.

Publish the final maps before people start using the app. Phones keep deck images they have already downloaded, so a
corrected image with the same name may not reach them.

## Android APK

The Tricordarr forum post links to the APK by its versioned file name. When you add a new one, update the name in
`scripts/setup_automation.py` in `twitarr-prod`.

## Check it

These should both succeed:

```sh
curl -f https://<server>/public/clients/tricordarr.json
curl -f -o /dev/null https://<server>/public/ship/<ship code>/ship.json
```

Then connect the app to that server and open the deck map. Use a release build, since a developer setting can override
the ship.
