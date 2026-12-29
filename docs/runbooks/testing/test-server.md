# Test Server

Which Swiftarr server the app talks to, and how to make a local instance reachable from each kind of
device. The choices live in `src/Libraries/Network/ServerChoices.ts`; the setting is changed in the app's
server URL settings.

## The choices

| Choice     | URL                                                                   |
| ---------- | --------------------------------------------------------------------- |
| Production | `https://twitarr.com`                                                 |
| Beta       | `https://beta.twitarr.com`                                            |
| Alpha      | `https://alpha.twitarr.com`                                           |
| Emulator   | iOS: `http://127.0.0.1:3050`; Android: `http://10.0.2.2:3050`         |
| Start      | `https://start.twitarr.com`                                           |
| Other      | Any URL typed in by hand                                              |

## Servers automated tests may use

- `https://alpha.twitarr.com`
- `https://beta.twitarr.com`
- A local Swiftarr (see below), when the work needs one

The other choices in the table exist in the app but are not for automated tests. In particular, never point
automated runs at Production. Use a local Swiftarr only when the work needs one (unreleased API changes,
destructive data, offline); otherwise use Alpha or Beta.

Maestro flows take the server and Metro addresses as environment variables (`SERVER_URL`, `METRO_URL`),
documented in the header of each flow. The routes below say what to put in them.

## Local Swiftarr: which route

A local Swiftarr listens on port 3050 on the host (your laptop). How a device reaches it depends on the device
type from `.fixtures/devices.local.json`:

Use the default route for the device type. The alternatives are listed after it and are not the default.

| Device           | Default route | Setup                                                                       |
| ---------------- | ------------- | --------------------------------------------------------------------------- |
| iOS simulator    | Emulator      | None. A simulator shares the host's network, so `127.0.0.1` is the host.    |
| Android emulator | Emulator      | None. `10.0.2.2` is the emulator's alias for the host.                      |
| Android hardware | ngrok tunnel  | Pick Other and enter the tunnel's `https://` URL (see "ngrok tunnel").      |
| iOS hardware     | ngrok tunnel  | Pick Other and enter the tunnel's `https://` URL (see "ngrok tunnel").      |

Alternatives, only when the user asks for them: on Android hardware, `adb -s <id> reverse tcp:3050 tcp:3050`
with Other and `http://127.0.0.1:3050` (not tried so far); on iOS hardware, the host's LAN
address (see "LAN address").

Flows pick the server with `SERVER_URL`: set it to the tunnel URL for hardware, and leave it unset for
simulators and emulators (the flow then uses the Emulator choice). Typing a URL into the Other field on
Android hardware requires the Maestro input method; see [Device Settings](device-settings.md).

Notes:

- The Emulator choice does not work on Android hardware: `10.0.2.2` only exists inside the emulator.
- `adb reverse` mappings are lost when the device disconnects or adb restarts. Re-run it if connections
  start failing after a reconnect.
- Swiftarr must listen on an address the route can reach. For the LAN-address route that means all
  interfaces (`0.0.0.0`), not only localhost.

### ngrok tunnel

Works for any device on any network and gives an `https://` URL.

Connecting always includes this step; do not assume a tunnel exists, and do not create a second one if
one already does.

1. Look for an existing tunnel to port 3050. First ask the local ngrok agent:
   `curl -s http://127.0.0.1:4040/api/tunnels`. A connection refused means no agent is running. If a
   tunnel's `config.addr` points at port 3050 (`localhost:3050` or `http://localhost:3050`), reuse its
   `public_url`. (If several agents run, the agent API may be on another port; the ngrok MCP's
   `gw_list_endpoints` also lists endpoints for the account.)
2. If none exists, start one in the background: `ngrok http 3050` (add the reserved domain if one is
   configured, so the URL stays the same between runs). Then read the `public_url` from the agent API
   above. A tunnel only exists while this agent process is running.
3. Verify before using it. Request `<public_url>/api/v3/client/health` and check the response body comes from
   Swiftarr, not an ngrok HTML page; a bare status code on the root is not enough, because an ngrok warning
   page can also return 200. The app's own server check on the OOBE Server URL screen ("Server check
   passed!") is the final confirmation.
4. Enter the `https://...` URL under Other in the app.

Leave a tunnel you started running for the session; stop it (kill that `ngrok` process) when the run is
done unless the user wants it kept. Never stop one you did not start.

The tunnel makes the local Swiftarr reachable from the internet. Restrict it (ngrok IP or traffic
policies) if the instance holds anything that should not be public. Tunnel URLs and domains belong in
`.fixtures/devices.local.json` or the user's notes, never in committed docs.

### LAN address (iOS hardware)

The phone and the host must be on the same network, and the network must allow device-to-device traffic.
Enter `http://<host-LAN-IP-or-.local-name>:3050` under Other. The first connection prompts for Local
Network permission; if it was denied, requests fail without a clear error. Re-enable it in the app's
iOS Settings.

## Why plain http works here

The Server URL form assumes `https://`, so type the `http://`. It accepts plain http only where the rules below
allow it.

- iOS: `ios/Tricordarr/Info.plist` has `NSAllowsLocalNetworking` on and `NSAllowsArbitraryLoads` off, so
  plain `http://` is allowed for local-network targets (IP addresses and `.local` names) and blocked for
  everything else. A plain-http URL on a normal public hostname will be refused on iOS; use the https
  tunnel URL instead.
- Android: `android/app/src/debug/res/xml/network_security_config.xml` permits cleartext traffic in debug
  builds, so plain `http://` works for any host. Debug builds also trust user-installed certificates,
  which matters for a local self-signed instance.
