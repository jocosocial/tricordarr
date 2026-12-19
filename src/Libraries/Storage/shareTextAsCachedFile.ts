import {File, Paths} from 'expo-file-system';
import Share from 'react-native-share';

import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('shareTextAsCachedFile.ts');

export type ShareTextAsCachedFileResult = 'shared' | 'cancelled';

const isShareCancelled = (error: unknown) =>
  error instanceof Error && (/cancell?ed/i.test(error.message) || /did not share/i.test(error.message));

/**
 * The file most recently written for sharing. It is removed before the next one is written, so at most one shared file
 * is left in the cache. It can't be removed as soon as the share sheet closes: the app that received it may still be
 * reading it.
 */
let lastSharedFile: File | undefined;

interface ShareTextAsCachedFileParams {
  /** Filename with extension, used as the cache file and share filename. */
  fileName: string;
  mimeType: string;
  contents: string;
}

/**
 * Writes text to a cache file and opens the system share sheet. The file written for the previous share is deleted first.
 * Cache is required so Android FileProvider can serve the file; documents-directory
 * URIs are not in that provider's paths and NPEs on getScheme().
 */
export const shareTextAsCachedFile = async ({
  fileName,
  mimeType,
  contents,
}: ShareTextAsCachedFileParams): Promise<ShareTextAsCachedFileResult> => {
  try {
    try {
      if (lastSharedFile?.exists) {
        lastSharedFile.delete();
      }
    } catch (cleanupError) {
      // Leaving an old file behind is better than failing to share the new one.
      logger.warn('Could not remove the previously shared file', cleanupError);
    }
    const shareFile = new File(Paths.cache, fileName);
    lastSharedFile = shareFile;
    shareFile.create({intermediates: true, overwrite: true});
    await shareFile.write(contents);
    const shareResult = await Share.open({
      url: shareFile.uri,
      type: mimeType,
      filename: fileName,
      failOnCancel: false,
    });
    if (shareResult.dismissedAction) {
      return 'cancelled';
    }
    return 'shared';
  } catch (error) {
    if (isShareCancelled(error)) {
      return 'cancelled';
    }
    throw error;
  }
};
