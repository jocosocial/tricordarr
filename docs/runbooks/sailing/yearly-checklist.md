# Yearly Checklist

What has to happen before each sailing, in order.

## Early in the year

- Move to the next cruise year's version. See [Releasing](../releases/releasing.md).
- Upgrade Expo to a recent supported SDK. Expo decides the React Native version. See
  [Upgrading](../releases/upgrading.md).
- Set the ship. Each server names it in [`tricordarr.json`](server-setup.md#tricordarrjson), and the default
  `shipCode` in `src/Libraries/ServerProfile.ts` covers a server that doesn't, so change that too. A ship we haven't
  sailed on also needs a new ship code, and deck maps from
  [map-extractor](https://github.com/jocosocial/map-extractor).

## At least two months before

- Submit to both stores for review. The point is to find review problems while there is time to fix them.
  - Reviewers sign in to the Beta server, so check that it is up and the accounts in the
    [review notes](../releases/app-store-review.md) work.
  - Retake the [screenshots](../releases/store-screenshots.md) if the ship or the UI changed.

## When pre-registration opens

This is about one month before.

- Stop major feature work. From here on it's bug fixes and UX.
- Coordinate any exception with Swiftarr.

## Before boarding

- Release the final build to both stores.
- Set up the production server for that build. See [Server Setup](server-setup.md).
