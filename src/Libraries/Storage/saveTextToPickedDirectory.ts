import {Directory} from 'expo-file-system';
import {StorageAccessFramework} from 'expo-file-system/legacy';

import {getAvailableFileName, getDownloadFileName, sanitizeDownloadBaseName} from '#src/Libraries/Download';
import {isAndroid} from '#src/Libraries/Platform/Detection';

export type SaveToPickedDirectoryResult = 'saved' | 'cancelled';

const isPickerCancelled = (error: unknown) => error instanceof Error && /cancell?ed/i.test(error.message);

interface SaveTextToPickedDirectoryParams {
  /** Filename without extension; the mime type determines the extension. */
  baseName: string;
  mimeType: string;
  contents: string;
}

/**
 * Prompts the user to pick a folder and writes a text file there. A name already in the folder is numbered, never
 * overwritten.
 * Android uses the legacy Storage Access Framework because Directory.createFile
 * NPEs on SAF URIs from pickDirectoryAsync.
 */
export const saveTextToPickedDirectory = async ({
  baseName,
  mimeType,
  contents,
}: SaveTextToPickedDirectoryParams): Promise<SaveToPickedDirectoryResult> => {
  try {
    // Directory.createFile NPEs on Android SAF URIs from pickDirectoryAsync.
    // The legacy Storage Access Framework APIs are reliable here.
    if (isAndroid) {
      const permissions = await StorageAccessFramework.requestDirectoryPermissionsAsync();
      if (!permissions.granted) {
        return 'cancelled';
      }
      const destUri = await StorageAccessFramework.createFileAsync(
        permissions.directoryUri,
        sanitizeDownloadBaseName(baseName),
        mimeType,
      );
      await StorageAccessFramework.writeAsStringAsync(destUri, contents);
    } else {
      const directory = await Directory.pickDirectoryAsync();
      // Unlike the Android call above, this does not add an extension from the mime type. Without one the file is
      // saved as untyped "data" that no app offers to open. It also throws if the name is taken, and Android numbers a
      // duplicate itself, so do the same here rather than failing or replacing the earlier file.
      const takenNames = new Set(directory.list().map(item => item.name));
      const fileName = getAvailableFileName(getDownloadFileName({baseName, mimeType, contents}), takenNames);
      const destFile = directory.createFile(fileName, mimeType);
      await destFile.write(contents);
    }
    return 'saved';
  } catch (error) {
    if (isPickerCancelled(error)) {
      return 'cancelled';
    }
    throw error;
  }
};
