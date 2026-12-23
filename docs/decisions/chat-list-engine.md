# Chat List Engine

Chats and threads use FlashList, with the oldest post first.

**Instead of LegendList.** We used it before. Most of our chat code was there to correct its position, and it was a second
list library in the app.

**Instead of an upside-down list.** Starting at the end would be free. But on Android it puts the scroll bar on the left and
makes screen readers go backwards, and every position and day divider would have to be worked out in reverse.

**Instead of React Native's own list, as Bluesky does.** Theirs turns off recycling, which long threads full of photos
can't afford. It also never opens at the first unread post.

The cost is a patch to FlashList, which has to be redone for each new version.

How it works is in [Chat List](../architecture/interface/chat-list.md).
