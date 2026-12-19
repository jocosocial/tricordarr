import {useQueryClient} from '@tanstack/react-query';
import {useCallback, useMemo, useSyncExternalStore} from 'react';

import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {getLinkTitleTarget, truncateLinkTitle} from '#src/Libraries/Links/LinkTitles';
import {extractPathFromTricordarrUrl, extractPathFromWebUrl} from '#src/Libraries/UrlParser';

/**
 * The title of whatever a Twitarr link points at, if the query cache already holds it, so link text can say
 * "Movie Night" instead of "Forum Link". Never fetches: some detail GETs (forum threads, fezzes) mark posts
 * read, so a link in a post must not trigger one. Updates when the target's query enters or changes in the cache.
 *
 * @param url - The link as written in the content: a web URL, a `tricordarr://` URL or a relative path
 * @returns The title, or undefined to fall back to the generic link text
 */
export const useLinkTitle = (url: string): string | undefined => {
  const queryClient = useQueryClient();
  const {queryKeyExtraData} = useSwiftarrQueryClient();
  const target = useMemo(
    () => getLinkTitleTarget(extractPathFromTricordarrUrl(url) ?? extractPathFromWebUrl(url)),
    [url],
  );
  // Entries belong to one session and server; another account's cached titles must not show here.
  const sessionKey = useMemo(() => JSON.stringify(queryKeyExtraData), [queryKeyExtraData]);

  const getSnapshot = useCallback((): string | undefined => {
    if (!target) {
      return undefined;
    }
    if (target.inlineTitle !== undefined) {
      return truncateLinkTitle(target.inlineTitle);
    }
    // Prefix match on the endpoint alone: a thread opened from a post is cached with a `startPost` param in the
    // second slot of its key.
    const queries = queryClient.getQueryCache().findAll({queryKey: [target.endpoint]});
    for (const query of queries) {
      if (JSON.stringify(query.queryKey.slice(2)) !== sessionKey) {
        continue;
      }
      const title = target.rule.title(query.state.data);
      if (title !== undefined) {
        return truncateLinkTitle(title);
      }
    }
    return undefined;
  }, [queryClient, sessionKey, target]);

  const subscribe = useCallback(
    (onChange: () => void) => queryClient.getQueryCache().subscribe(onChange),
    [queryClient],
  );

  return useSyncExternalStore(subscribe, getSnapshot);
};
