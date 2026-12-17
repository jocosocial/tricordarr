import Share from 'react-native-share';

export type ShareLocalFileResult = 'shared' | 'cancelled';

const isShareCancelled = (error: unknown) =>
  error instanceof Error && (/cancell?ed/i.test(error.message) || /did not share/i.test(error.message));

interface ShareLocalFileParams {
  /** `file://` URI of the file. On Android it must be in the cache directory, which the FileProvider serves. */
  uri: string;
  mimeType: string;
  /** Filename with extension, shown by the share sheet. */
  fileName: string;
}

/**
 * Opens the system share sheet for a file already on the device, such as a downloaded PDF in the cache.
 */
export const shareLocalFile = async ({
  uri,
  mimeType,
  fileName,
}: ShareLocalFileParams): Promise<ShareLocalFileResult> => {
  try {
    const shareResult = await Share.open({url: uri, type: mimeType, filename: fileName, failOnCancel: false});
    return shareResult.dismissedAction ? 'cancelled' : 'shared';
  } catch (error) {
    if (isShareCancelled(error)) {
      return 'cancelled';
    }
    throw error;
  }
};
