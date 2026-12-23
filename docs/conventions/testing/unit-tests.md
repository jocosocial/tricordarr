# Unit Tests

Jest tests cover rules: what belongs in a list, where a link goes, what time a form means.

- **Move the rule into a pure function and test that.** Hooks and components should only fetch, call the rule and render.
  Test a hook or component directly when the behavior is in the wiring itself.
- **Pass in anything that changes**, such as the current time, the zone table or the platform. A test must give the same
  result on any day and any machine.
- **A new cache reducer rule isn't finished without a test.** A mistake there shows people wrong data, and nothing else
  catches it.
- **Bug fixes get a test that failed before the fix**, when a unit test can reach the bug.

Put new tests in `__tests__/unit`. Shared fixtures go in `tests/fixtures`.

Tests run in UTC. To prove that code ignores the phone's own zone, a test has to set another one. See
[Test Setup](../../architecture/testing/test-setup.md). What to cover for times is in
[Ship Time](../concepts/time.md).
