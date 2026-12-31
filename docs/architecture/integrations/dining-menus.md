# Dining Menus

The app shows Holland America's dining menus, which come from the cruise line and not from Swiftarr. The feature is an
experiment, so the user has to turn on experiments to see it.

**The server decides where menus come from**, with `spec.menuContentBaseUrl` in its `tricordarr.json`. Without it, menus are
hidden.

| Server runs | `menuContentBaseUrl` | Works from |
|---|---|---|
| On land | `https://moapp-navigator.hollandamerica.com/ds-public/api/anchor/api` | Anywhere with internet |
| On the ship | `https://navigator.hollandamerica.com/anchor/api` | The ship's Wi-Fi, without an internet package |

- **The ship decides which menus appear.** Its code comes from the server's profile (see
  [Server Setup](../../runbooks/sailing/server-setup.md#tricordarrjson)). A new ship needs a menu code in
  `ShipCodeHelpers`.
- **Nothing about the user is sent**, only the app's name and version.
- **Menus are PDFs**, downloaded before they are shown. On Android, their text can't be selected and links don't work.

To check whether a device is on the ship's network, open `https://moapp-navigator.hollandamerica.com/myip`. On board, the
answer is the word `ship`.
