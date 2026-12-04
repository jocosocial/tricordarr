import type {InfiniteData} from '@tanstack/react-query';
import {useMemo} from 'react';

import {getForumThreadReadState} from '#src/Libraries/ChatList/InitialScroll';
import type {ForumData} from '#src/Structs/ControllerStructs';

/**
 * Derives a unified ForumData from an InfiniteData<ForumData> returned by
 * React Query's infinite query. Metadata comes from the first page; posts
 * are flattened across all pages. `paginator.total` is the max across pages
 * so a later page's server total is not hidden by a stale first page.
 * `readCount` is the server-chosen page's (see `getForumThreadReadState`).
 *
 * This is pure derivation -- no state, no copy, no sync. It recomputes only
 * when the React Query `data` reference changes.
 */
export const useForumData = (data: InfiniteData<ForumData> | undefined): ForumData | undefined => {
  return useMemo(() => {
    if (!data || data.pages.length === 0) {
      return undefined;
    }

    const firstPage = data.pages[0];
    // Deduplicate by postID so overlapping pages (e.g. from race conditions
    // or stale cache) never produce duplicate keys in the list.
    const seen = new Set<number>();
    const posts = data.pages
      .flatMap(p => p.posts)
      .filter(p => {
        if (seen.has(p.postID)) {
          return false;
        }
        seen.add(p.postID);
        return true;
      });

    return {
      forumID: firstPage.forumID,
      categoryID: firstPage.categoryID,
      title: firstPage.title,
      creator: firstPage.creator,
      isLocked: firstPage.isLocked,
      isFavorite: firstPage.isFavorite,
      isMuted: firstPage.isMuted,
      eventID: firstPage.eventID,
      isPinned: firstPage.isPinned,
      paginator: {
        start: firstPage.paginator.start,
        total: Math.max(...data.pages.map(p => p.paginator.total)),
        limit: posts.length,
      },
      posts,
      // Each page reports the read count from before its own fetch; the merged view uses the one
      // from the page the server chose, which is where the user was when the thread opened.
      readCount: getForumThreadReadState(data)?.readCount ?? firstPage.readCount,
    };
  }, [data]);
};
