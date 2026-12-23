# Chat List

`ChatList` shows every chat and forum thread. It opens where you left off, loads in both directions, and never moves what
you are reading.

It is built on FlashList, with code around it for the cases FlashList gets wrong. Each file in `src/Libraries/ChatList`
says which problem it solves. Read its header before changing it. Why we chose FlashList is in
[Chat List Engine](../../decisions/chat-list-engine.md).

## What must stay true

- A chat you have read opens at the end. Otherwise it opens at the "New" divider, or at the post a link points to.
- Loading older posts never moves or reloads the ones on screen.
- New posts scroll into view only if you were already near the end. Your own post always does.
- Opening or closing the keyboard keeps the end in view if you were there.
- The user's finger always wins over any scroll of ours.

## Using it

- **One screen per chat.** The chat and thread routes set `getId`, so a link to another chat opens a new screen. Reusing
  the open one carries over the old chat's position and can crash the list.
- **The opening position is only read once.** Work it out, freeze it, and remount the list with a `key` when it is known.
- **Keep the overlay up until `onReadyToShow`.** It always fires, even for an empty chat.
- **Don't scroll after sending.** The list does it.

## Changing it

- **Only the scroll arbiter scrolls the list.** Add an event and a command to it instead of calling `scrollTo` from a hook.
- **Never add a delay or a frame count.** Listen for the event you are waiting for. Timeouts are only a safety net, and one
  that fires logs a warning. Treat that warning as a bug.
- **Always pass `keyExtractor`.** Without it, FlashList silently stops holding the position.
- **A loaded row can't change height when older posts arrive**, or the text below it moves. That is why day dividers belong
  to the gap between posts and not to a post.
- **Don't rely on scroll events to load pages.** A list too short to scroll never sends any.
- **Don't put a spacer in the footer.** FlashList leaves the footer out when it works out where the end is.
- **Don't animate rows** with Reanimated's `entering`, `exiting` or `layout`. FlashList doesn't support it.

## FlashList is patched

The patch keeps the visible posts mounted and still while older ones load. Only `ChatList` turns it on. FlashList is
pinned to one version, because the patch depends on its internals.

Test on devices after changing this list or upgrading FlashList, using the chat scenarios in
[Manual Checks](../../runbooks/testing/manual-checks.md#chat-scenarios). If starting from the end misbehaves after an
upgrade, turn off `START_RENDERING_FROM_BOTTOM`. Short chats will then sit at the top of the screen.
