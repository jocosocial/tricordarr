# Test Setup

## Unit tests

Jest always runs in UTC, so results don't depend on whose machine it is.

That also hides bugs that only appear in other zones. Setting `process.env.TZ` inside a test does nothing, because tests
get a copy of the environment. A test that needs another device zone uses the `DeviceZoneEnvironment` environment and
wraps its body in `withDeviceZone`. That helper fails if the zone didn't really change. `TestScheduleMarker.ts` is an
example.

`tests/fixtures/ShipTimeTables.ts` holds real zone tables from past and coming cruises.

Native modules are replaced by mocks in `jest.config.js`. A passing test says nothing about the native side.

## End-to-end tests

Flows drive a development build against a real Swiftarr. Nothing is mocked, so a flow depends on the server's data and on
what earlier flows left behind.

- **`SetupApp.yaml` clears the app's data.** Any flow that starts with it leaves the app signed out of whatever it was
  signed in to.
- **A development build can't be cold-started by a link.** Its launcher swallows the link. Most flows reload the bundle
  instead, which starts the app's JavaScript over. A true cold start needs a standalone build.
- **Metro has two addresses.** The device reaches it at one, and the computer running Maestro at another. Flows that
  reload the bundle need both.
