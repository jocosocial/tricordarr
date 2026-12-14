import {Directory, File, Paths} from 'expo-file-system';

import {createLogger} from '#src/Libraries/Logger';

const logger = createLogger('ComposerDraftImageStorage.ts');

/**
 * Root folder of every session's draft photos. Lives in the documents directory, like the query
 * cache, so the OS cannot evict it.
 */
const getRootDirectory = () => new Directory(Paths.document, 'composer-drafts');

const getSessionDirectory = (sessionID: string) => new Directory(getRootDirectory(), sessionID);

const getDraftDirectory = (sessionID: string, draftID: string) =>
  new Directory(getSessionDirectory(sessionID), draftID);

/**
 * Delete a folder if it exists. expo-file-system throws if it is missing.
 */
const deleteDirectoryIfExists = (directory: Directory) => {
  if (directory.exists) {
    directory.delete();
  }
};

/**
 * Photos are stored as base64 text, one file per photo, because a draft's photos are too large for an
 * AsyncStorage value (Android caps a row at about 2MB). Each file is written to a sibling temp file and
 * moved into place, so a kill mid-write cannot leave a truncated photo that restores as a corrupt image.
 */
export const ComposerDraftImageStorage = {
  /**
   * Replace a draft's photos with `images` (base64 strings).
   *
   * @returns The file names written, in order, for the draft's index.
   */
  writeImages: async (sessionID: string, draftID: string, images: string[]): Promise<string[]> => {
    const directory = getDraftDirectory(sessionID, draftID);
    deleteDirectoryIfExists(directory);
    if (images.length === 0) {
      return [];
    }
    directory.create({intermediates: true, idempotent: true});
    const names: string[] = [];
    for (const [index, image] of images.entries()) {
      const name = `${index}.b64`;
      const tmp = new File(directory, `${name}.tmp`);
      await tmp.write(image);
      await tmp.move(new File(directory, name), {overwrite: true});
      names.push(name);
    }
    return names;
  },

  /**
   * Read one photo back as base64, or null when its file is gone or unreadable.
   */
  readImage: async (sessionID: string, draftID: string, name: string): Promise<string | null> => {
    try {
      const file = new File(getDraftDirectory(sessionID, draftID), name);
      if (!file.exists) {
        return null;
      }
      return await file.text();
    } catch (error) {
      logger.error('Failed to read draft image', name, error);
      return null;
    }
  },

  /**
   * Delete a draft's photos.
   */
  removeDraftImages: (sessionID: string, draftID: string): void => {
    try {
      deleteDirectoryIfExists(getDraftDirectory(sessionID, draftID));
    } catch (error) {
      logger.error('Failed to delete draft images', draftID, error);
    }
  },

  /**
   * Delete every draft photo of a session.
   */
  removeSessionImages: (sessionID: string): void => {
    try {
      deleteDirectoryIfExists(getSessionDirectory(sessionID));
    } catch (error) {
      logger.error('Failed to delete session draft images', sessionID, error);
    }
  },
};
