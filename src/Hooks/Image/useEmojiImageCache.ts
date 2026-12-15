import FastImage from '@d11/react-native-fast-image';
import {useEffect, useState} from 'react';

import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('useEmojiImageCache.ts');

/** Wait at least this long after the catalog loads before downloading anything. */
const PRELOAD_MIN_DELAY_MS = 30 * 1000;
/** Plus up to this much at random, so devices that start together do not download together. */
const PRELOAD_JITTER_MS = 60 * 1000;
/** Gap between two downloads. One image at a time, never a burst. */
const PRELOAD_INTERVAL_MS = 5 * 1000;

/**
 * Finds the file of each emoji image in FastImage's disk cache, and slowly downloads the ones that
 * are missing so they are on disk before a post or the picker needs them.
 *
 * Returns a map from remote URI to `file://` URI for every image already on disk. Drawing from the
 * file, as APIImage does, keeps FastImage from revalidating the remote URL with another GET. An
 * image not in the map is drawn from its remote URI and FastImage downloads it on first use, so the
 * background downloads are only a head start: they wait a jittered delay, then fetch one image every
 * few seconds, and stop if the caller unmounts (a session change). An emoji image is never changed in
 * place (a new picture is a new emoji with its own URL), so a cached file never goes stale.
 *
 * @param uris Remote image URIs, in the order to fetch them. Keep the array stable between renders.
 * @param enabled False to do nothing, for example before setup has finished.
 */
export const useEmojiImageCache = (uris: string[], enabled: boolean): ReadonlyMap<string, string> => {
  const [cached, setCached] = useState<ReadonlyMap<string, string>>(() => new Map());

  useEffect(() => {
    if (!enabled || uris.length === 0) {
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    /** The cached file URI of an image, or undefined if it is not on disk. */
    const lookup = async (uri: string): Promise<string | undefined> => {
      try {
        const path = await FastImage.getCachePath({uri});
        return path ? `file://${path}` : undefined;
      } catch (error) {
        logger.warn('Failed to get emoji cache path', error);
        return undefined;
      }
    };

    /** Records the files found so far, in one state update. */
    const record = (found: Array<[string, string]>) => {
      if (!cancelled && found.length > 0) {
        setCached(previous => new Map([...previous, ...found]));
      }
    };

    /** Downloads the missing images one at a time, then records the files they landed in. */
    const preloadNext = (missing: string[]) => {
      const [uri, ...rest] = missing;
      if (cancelled || uri === undefined) {
        return;
      }
      FastImage.preload([{uri, priority: FastImage.priority.low}]);
      timer = setTimeout(() => {
        // FastImage.preload has no completion callback; by the next turn the image has usually
        // landed. One still in flight is drawn from its remote URI, which is no worse.
        lookup(uri)
          .then(file => record(file ? [[uri, file]] : []))
          .catch(() => undefined)
          .finally(() => preloadNext(rest));
      }, PRELOAD_INTERVAL_MS);
    };

    const run = async () => {
      const results = await Promise.all(uris.map(async uri => [uri, await lookup(uri)] as const));
      record(results.filter((entry): entry is [string, string] => entry[1] !== undefined));
      const missing = results.filter(([, file]) => file === undefined).map(([uri]) => uri);
      if (cancelled || missing.length === 0) {
        return;
      }
      timer = setTimeout(() => preloadNext(missing), PRELOAD_MIN_DELAY_MS + Math.random() * PRELOAD_JITTER_MS);
    };
    run().catch(error => logger.warn('Failed to check emoji cache', error));

    return () => {
      cancelled = true;
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [enabled, uris]);

  return cached;
};
