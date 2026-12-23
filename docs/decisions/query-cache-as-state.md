# The Query Cache Is the Only Store

Server data lives in the React Query cache and nowhere else. When a write succeeds, a cache reducer applies its effect to
the cached data. The app doesn't refetch to find out what changed.

**Instead of refetching after each write.** This is the usual React Query advice, and it is simpler. On the ship's
network a refetch is slow and may fail, so the user would see old data right after a successful change.

**Instead of a separate store.** Bluesky keeps changes in a second layer over its cache. That gives two places to look
for the truth, and lists still have to be corrected when an item no longer belongs in them.

The cost is that every write needs code that knows which cached lists it affects. Admin screens are exempt, because few
people use them and the server computes most of what they show.

The rules are in [Cache and State](../conventions/data/cache-and-state.md).
