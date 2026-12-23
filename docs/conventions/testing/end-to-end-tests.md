# End-to-End Tests

Maestro flows cover what unit tests can't: navigation, native behavior, and whole tasks such as signing in. To run them,
see [Running Flows](../../runbooks/testing/running-flows.md).

## Writing a flow

- **Make it fail once.** Break the code it covers and check that the flow notices. An assertion on visible text can match
  something else on the screen.
- **Say what it needs in its header comment:** its purpose, what must be true before it starts, and every variable it
  reads. The header is the only place these are written down.
- **Leave it repeatable.** If it uses something up, such as a registration code, or wipes the app's data, say so in the
  header.
- **Select by test ID, not by text**, unless the text is what you are testing.
- Put steps shared by several flows in a `subflows` directory.

## Test IDs

Every form field and interactive button needs a `testID`, named `{formOrScreen}{Control}-{kind}`. For example, the
username field on the login form is `loginUsername-input`.

- The first part is camelCase with no spaces or punctuation.
- The kind says what the control is, such as `input`, `button` or `switch`. Copy the kind from a similar control instead
  of inventing one.
- It only has to be unique on the screen.
- Put it on the control that is tapped or typed in, not on a view around it.

Some shared components build the ID themselves from a prefix or a label, so check the component's props first.
