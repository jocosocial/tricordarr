import React, {type PropsWithChildren, useMemo} from 'react';

import {
  type CustomEmoji,
  EmojiCatalogContext,
  type EmojiCatalogContextType,
} from '#src/Context/Contexts/EmojiCatalogContext';
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {useEmojiImageCache} from '#src/Hooks/Image/useEmojiImageCache';
import {joinUrl} from '#src/Libraries/UrlParser';
import {useClientEmojiQuery} from '#src/Queries/Client/ClientQueries';

/**
 * Provides the custom emoji catalog. Swiftarr's `/client/emoji` is the only definition of custom
 * emoji; the app bundles none, so the server can add or retire one without an app release. Until
 * the catalog first loads, emoji tokens render as plain text.
 *
 * Nothing is requested until setup has finished, so a fresh install does not add to the load on a
 * server everyone is signing in to at once. Images are drawn from FastImage's disk cache once there,
 * and the missing ones are downloaded slowly in the background (see useEmojiImageCache).
 */
export const EmojiCatalogProvider = ({children}: PropsWithChildren) => {
  const {oobeCompleted} = useOobe();
  const {serverUrl} = useSwiftarrQueryClient();
  const {data} = useClientEmojiQuery({enabled: oobeCompleted});

  const remoteUris = useMemo(() => (data ?? []).map(emoji => joinUrl(serverUrl, emoji.imageURL)), [data, serverUrl]);
  const cachedFiles = useEmojiImageCache(remoteUris, oobeCompleted);

  const customEmoji = useMemo<CustomEmoji[]>(
    () =>
      (data ?? []).map((emoji, index) => ({
        reaction: emoji.reaction,
        name: emoji.name,
        uri: cachedFiles.get(remoteUris[index]) ?? remoteUris[index],
      })),
    [cachedFiles, data, remoteUris],
  );

  const value = useMemo<EmojiCatalogContextType>(() => {
    // A Map rather than an object: lookups use arbitrary words from post text, and on a plain
    // object a word like `constructor` would find an inherited member.
    const byToken = new Map(customEmoji.map(emoji => [emoji.reaction, emoji]));
    return {
      customEmoji,
      getCustomEmoji: token => byToken.get(token),
      getReactionName: reaction => byToken.get(reaction)?.name ?? reaction,
    };
  }, [customEmoji]);

  return <EmojiCatalogContext.Provider value={value}>{children}</EmojiCatalogContext.Provider>;
};
