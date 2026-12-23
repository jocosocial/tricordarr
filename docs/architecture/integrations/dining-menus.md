# Dining Menus

Holland America dining menus, behind the experiments gate. The menus come from Holland America's Navigator API, not
Swiftarr. The app never chooses where to fetch them: the server's `tricordarr.json` does.

## Configuration

`/public/clients/tricordarr.json` carries the API root in `spec.menuContentBaseUrl`:

```json
{"spec": {"latestVersion": "...", "menuContentBaseUrl": "https://moapp-navigator.hollandamerica.com/ds-public/api/anchor/api"}}
```

- Set: the app uses it as-is. It appends `search?r=<ship code>&t=menu&hydrate=true` for the menu list and the
  `content/...` paths from the response for files.
- Unset or blank: the feature is disabled. The drawer entry is hidden and the dining screens say menus are not
  available on this server.
- Experiments must still be on (`enableExperiments`).

Code: `useMenuContentBaseUrl` (`src/Hooks/Server`), `useHalMenusQuery` (`src/Queries/Dining/DiningQueries.ts`),
`DiningFeatureScreen` (the gate).

## The two Navigator URLs

Both serve the same paths. Pick the one that fits where the server runs.

| Where | `menuContentBaseUrl` | Reachable from |
| --- | --- | --- |
| Shoreside (cloud) | `https://moapp-navigator.hollandamerica.com/ds-public/api/anchor/api` | Anywhere with internet |
| Onboard (ship LAN) | `https://navigator.hollandamerica.com/anchor/api` | Ship Wi-Fi only, and works without an internet package |

A server on the ship (or one that must work without internet) should use the onboard URL; a shoreside server should use
the cloud one.

The app used to choose between them itself by requesting `https://moapp-navigator.hollandamerica.com/myip`, which the
ship's network intercepts and answers with the literal body `ship`. That probe, and the header icon that showed its
result, were removed when the URL moved into `tricordarr.json`. It is still a handy manual check that a device is on
the ship's network.

## Ship codes

The Navigator API keys menus by a lower-case ship code, which the app derives from the server profile's ship:
`eu` (Eurodam), `ko` (Koningsdam), `na` (Nieuw Amsterdam). See `ShipCodeHelpers.getHalNavigatorCode`.

## Requests

Requests carry no Swiftarr token. The only identifying header is a `User-Agent` of the app name and version (the API
asks clients to send one). Menu PDFs are downloaded to the cache (`dining-menus/`); see `docs/architecture/integrations/dependencies.md`, "PDF
viewing".
