import {Directory, EncodingType, File} from 'expo-file-system';
import {StorageAccessFramework} from 'expo-file-system/legacy';

import {getAvailableFileName, getDownloadFileExtension, sanitizeDownloadBaseName} from '#src/Libraries/Download';
import {isAndroid} from '#src/Libraries/Platform/Detection';
import type {SaveToPickedDirectoryResult} from '#src/Libraries/Storage/saveTextToPickedDirectory';

const isPickerCancelled = (error: unknown) => error instanceof Error && /cancell?ed/i.test(error.message);

interface SaveFileToPickedDirectoryParams {
  /** Filename without extension; the mime type determines the extension. */
  baseName: string;
  mimeType: string;
  /** `file://` URI of the file to copy, such as a downloaded PDF. */
  sourceUri: string;
}

/**
 * Prompts the user to pick a folder and copies a local file there, byte for byte. A name already in the folder is
 * numbered, never overwritten. The counterpart of `saveTextToPickedDirectory` for binary files; it follows the same
 * platform split (legacy Storage Access Framework on Android).
 */
export const saveFileToPickedDirectory = async ({
  baseName,
  mimeType,
  sourceUri,
}: SaveFileToPickedDirectoryParams): Promise<SaveToPickedDirectoryResult> => {
  try {
    const source = new File(sourceUri);
    const safeBaseName = sanitizeDownloadBaseName(baseName);
    if (isAndroid) {
      const permissions = await StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permissions.granted) {
        return 'cancelled';
      }
      const destUri = await StorageAccessFramework.createFileAsync(permissions.directoryUri, safeBaseName, mimeType);
      await StorageAccessFramework.writeAsStringAsync(destUri, await source.base64(), {
        encoding: 'base64',
      });
    } else {
      const directory = await Directory.pickDirectoryAsync();
      const takenNames = new Set(directory.list().map(item => item.name));
      const fileName = getAvailableFileName(`${safeBaseName}.${getDownloadFileExtension(mimeType)}`, takenNames);
      const destFile = directory.createFile(fileName, mimeType);
      await destFile.write(await source.base64(), {encoding: EncodingType.Base64});
    }
    return 'saved';
  } catch (error) {
    if (isPickerCancelled(error)) {
      return 'cancelled';
    }
    throw error;
  }
};
