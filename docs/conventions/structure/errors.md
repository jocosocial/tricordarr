# Errors

An error nobody handles should still reach the log. Errors that escape everything else are logged automatically, but
without saying which call caused them.

## Floating promises

Lint requires every promise to say what happens to it:

| Use | When |
|---|---|
| `await` | Something later depends on it |
| `void` | It can't fail, or it handles its own failure. `refetch()` is one |
| `.catch(error => logger.error(...))` | It can fail and nobody else would know, such as a native call |

Don't make an event handler or effect `async` just to satisfy the rule.

Lint misses `onPress={() => save()}`. The arrow returns the promise, and React Native drops it. Treat it the same way.

## Timers

Don't use `setTimeout` to wait for something to finish. The delay is a guess: too short on a slow device or network, and
wasted time otherwise. Await its promise or subscribe to its event, and if it has neither, add one. A native module can
declare an event in `specs/`.

A timer is right when time itself is the point, such as polling, backoff, debouncing or a timeout on something that may
never answer. Clear it when the effect that set it is cleaned up.

## Common sources

- **Socket messages:** use `parseSocketMessage()`, never `JSON.parse()`. It returns `undefined` for a message it can't read.
- **Opening a URL:** use `useOpenExternalUrl()`. The phone can refuse, and the user should be told.
- **Logging:** use `createLogger()`, never `console`.
- **A new error boundary** logs with `logBoundaryError`.

Settings > Developers > Errors triggers each kind of failure so you can check that it is logged.
