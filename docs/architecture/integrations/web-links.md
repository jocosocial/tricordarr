# Web Links

Links to Twitarr's website open in the app when it is installed, using iOS Universal Links and Android App Links.

## Claimed hosts

The app claims every page on the production, start, beta and alpha hosts. The list is built into the app, so changing it
takes a new release. A unit test checks that the copies in JavaScript, iOS and Android match.

- **Each host has to serve its own approval files**, without a redirect. That is why `www.twitarr.com` isn't claimed.
- **On Android 11 and older, one host that fails breaks all of them.** Every host must serve its file before a release.
- **The same hosts share saved passwords with the website**, so a password manager can fill in the login screen.
- **To send someone to a browser, use `openInBrowser()`.** A claimed link opened any other way comes straight back to the
  app.

## Links to another server

A link opens on the current server if it belongs to it, or to a main address such as `twitarr.com`.

Otherwise the app looks for accounts on the link's server. If exactly one is signed in, it switches to it. If not, it asks
what to do. The link is kept for 10 minutes while the user signs in, and dropped if they end up on a different server.

## Pages without a screen

A page the app has no screen for opens in a web view inside the app. IDs only match real IDs, so a page such as
`/forum/search` isn't mistaken for a thread.

Known gaps: downloads such as calendar files also open in the web view, and a link to the home page opens the app without
going anywhere.

## Keeping up with Swiftarr

`npm run codegen:site-routes` lists every page on Swiftarr's website. A unit test fails until each one has a screen, or a
reason in `specs/SiteRouteFallThroughs.json` for not having one.

## Testing links

Phones check the hosts over the internet, so this can't be set up for the first time on the ship. Test starting the app from
a link with a release build. A development build stops at its launcher.

Phones read a cached copy of the approval files, which can be out of date. For `twitarr.com`:

- [What iPhones see](https://app-site-association.cdn-apple.com/a/v1/twitarr.com)
- [What Android phones see](https://digitalassetlinks.googleapis.com/v1/statements:list?source.web.site=https://twitarr.com)

### iOS

```sh
xcrun simctl openurl booted <url>
```

You can also tap a link in Messages. Typing it into Safari won't open the app.

If links open in Safari, install the app again, because the check runs at install. To see why it failed, look for `SWCERR`:

```sh
xcrun simctl spawn booted log show --last 5m --info --debug --predicate 'process == "swcd"'
```

### Android

A debug build can't pass the check. Approve a host by hand:

```sh
adb shell pm set-app-links-user-selection --user 0 --package com.tricordarr true alpha.twitarr.com
```

A release build passes by itself. To check it, and to open a link:

```sh
adb shell pm get-app-links com.tricordarr
adb shell am start -a android.intent.action.VIEW -d https://twitarr.com/forums
```
