import AsyncStorage from '@react-native-async-storage/async-storage';
import {z} from 'zod';

import {FezType} from '#src/Enums/FezType';
import {createLogger} from '#src/Libraries/Logger';
import {ComposerDraftStorageKeys} from '#src/Libraries/Storage';
import {ComposerDraftImageStorage} from '#src/Libraries/Storage/ComposerDraftImageStorage';
import type {ImageUploadData} from '#src/Structs/ControllerStructs';

const logger = createLogger('ComposerDraftStorage.ts');

/**
 * What a draft belongs to: enough to list it and to open the screen that owns it. The title is
 * refreshed on every save so a renamed thread or chat catches up.
 */
export const ComposerDraftTargetSchema = z.discriminatedUnion('kind', [
  z.object({kind: z.literal('forum'), forumID: z.string(), title: z.string()}),
  z.object({kind: z.literal('fez'), fezID: z.string(), fezType: z.enum(FezType), title: z.string()}),
]);
export type ComposerDraftTarget = z.infer<typeof ComposerDraftTargetSchema>;

/**
 * The index of a draft as stored in AsyncStorage. Photos are named here and live in files
 * (ComposerDraftImageStorage); dates are ISO8601 strings.
 */
export const ComposerDraftSchema = z.object({
  target: ComposerDraftTargetSchema,
  text: z.string(),
  images: z.array(z.object({file: z.string(), shouldSaveToRoll: z.boolean()})),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type ComposerDraft = z.infer<typeof ComposerDraftSchema>;

/**
 * A draft's content as the composer uses it.
 */
export interface ComposerDraftContent {
  text: string;
  images: ImageUploadData[];
}

/**
 * Draft IDs by content: one draft per forum thread or fez.
 */
export const ComposerDraftIDs = {
  forum: (forumID: string) => `forum_${forumID}`,
  fez: (fezID: string) => `fez_${fezID}`,
};

/**
 * The draft ID of a target.
 */
export const getComposerDraftID = (target: ComposerDraftTarget) =>
  target.kind === 'forum' ? ComposerDraftIDs.forum(target.forumID) : ComposerDraftIDs.fez(target.fezID);

/**
 * Whether a draft holds nothing worth keeping: blank text and no photos. A draft of only photos is not empty.
 */
export const isEmptyDraft = (text: string, imageCount: number) => text.trim() === '' && imageCount === 0;

/**
 * Operations on one draft run one after another. A debounced save that is slow to land can therefore never
 * overwrite a delete issued after it.
 */
const chains = new Map<string, Promise<unknown>>();

const enqueue = <T>(key: string, task: () => Promise<T>): Promise<T> => {
  const previous = chains.get(key) ?? Promise.resolve();
  const next = previous.then(task, task);
  const tail = next.catch(() => undefined);
  chains.set(key, tail);
  void tail.then(() => {
    if (chains.get(key) === tail) {
      chains.delete(key);
    }
  });
  return next;
};

const parseDraft = (raw: string | null): ComposerDraft | null => {
  if (!raw) {
    return null;
  }
  try {
    const result = ComposerDraftSchema.safeParse(JSON.parse(raw));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
};

const readIndex = async (sessionID: string, draftID: string) =>
  parseDraft(await AsyncStorage.getItem(ComposerDraftStorageKeys.draft(sessionID, draftID)));

const removeNow = async (sessionID: string, draftID: string) => {
  await AsyncStorage.removeItem(ComposerDraftStorageKeys.draft(sessionID, draftID));
  ComposerDraftImageStorage.removeDraftImages(sessionID, draftID);
};

/**
 * Writes an index, or deletes the draft when it would be empty.
 */
const commit = async (sessionID: string, draftID: string, draft: ComposerDraft) => {
  if (isEmptyDraft(draft.text, draft.images.length)) {
    await removeNow(sessionID, draftID);
    return;
  }
  await AsyncStorage.setItem(ComposerDraftStorageKeys.draft(sessionID, draftID), JSON.stringify(draft));
};

/**
 * Per-session store of unsent composer drafts: text and photos, one draft per forum thread or fez.
 * Readable from headless code because nothing here touches React. Failures are logged and swallowed,
 * since a draft that cannot be saved must never break the composer.
 */
export const ComposerDraftStorage = {
  /**
   * A draft's text and photos, or null when there is none. A photo whose file is gone is skipped.
   */
  get: async (sessionID: string, draftID: string): Promise<ComposerDraftContent | null> => {
    try {
      return await enqueue(ComposerDraftStorageKeys.draft(sessionID, draftID), async () => {
        const draft = await readIndex(sessionID, draftID);
        if (!draft) {
          return null;
        }
        const images: ImageUploadData[] = [];
        for (const entry of draft.images) {
          const image = await ComposerDraftImageStorage.readImage(sessionID, draftID, entry.file);
          if (image) {
            images.push({image, _shouldSaveToRoll: entry.shouldSaveToRoll});
          } else {
            logger.warn('Draft photo missing, skipping', draftID, entry.file);
          }
        }
        return {text: draft.text, images};
      });
    } catch (error) {
      logger.error('Failed to read draft', draftID, error);
      return null;
    }
  },

  /**
   * Every draft of a session, newest first. Index only: no photo bytes are read.
   */
  list: async (sessionID: string): Promise<ComposerDraft[]> => {
    try {
      const prefix = ComposerDraftStorageKeys.sessionPrefix(sessionID);
      const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(prefix));
      if (keys.length === 0) {
        return [];
      }
      const entries = await AsyncStorage.getMany(keys);
      return Object.values(entries)
        .map(parseDraft)
        .filter((draft): draft is ComposerDraft => draft !== null)
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    } catch (error) {
      logger.error('Failed to list drafts', error);
      return [];
    }
  },

  /**
   * Saves the draft's text, keeping its photos. A blank draft with no photos is deleted instead.
   */
  setText: async (sessionID: string, target: ComposerDraftTarget, text: string): Promise<void> => {
    const draftID = getComposerDraftID(target);
    try {
      await enqueue(ComposerDraftStorageKeys.draft(sessionID, draftID), async () => {
        const existing = await readIndex(sessionID, draftID);
        const now = new Date().toISOString();
        await commit(sessionID, draftID, {
          target,
          text,
          images: existing?.images ?? [],
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        });
      });
    } catch (error) {
      logger.error('Failed to save draft text', draftID, error);
    }
  },

  /**
   * Replaces the draft's photos, keeping its text. A blank draft with no photos is deleted instead.
   * Images that carry only a server filename are skipped: reply composers never hold them.
   */
  setImages: async (sessionID: string, target: ComposerDraftTarget, images: ImageUploadData[]): Promise<void> => {
    const draftID = getComposerDraftID(target);
    try {
      await enqueue(ComposerDraftStorageKeys.draft(sessionID, draftID), async () => {
        const existing = await readIndex(sessionID, draftID);
        const local = images.filter(image => !!image.image);
        const names = await ComposerDraftImageStorage.writeImages(
          sessionID,
          draftID,
          local.map(image => image.image as string),
        );
        const now = new Date().toISOString();
        await commit(sessionID, draftID, {
          target,
          text: existing?.text ?? '',
          images: names.map((file, index) => ({file, shouldSaveToRoll: !!local[index]._shouldSaveToRoll})),
          createdAt: existing?.createdAt ?? now,
          updatedAt: now,
        });
      });
    } catch (error) {
      logger.error('Failed to save draft photos', draftID, error);
    }
  },

  /**
   * Deletes a draft and its photos.
   */
  remove: async (sessionID: string, draftID: string): Promise<void> => {
    try {
      await enqueue(ComposerDraftStorageKeys.draft(sessionID, draftID), () => removeNow(sessionID, draftID));
    } catch (error) {
      logger.error('Failed to delete draft', draftID, error);
    }
  },

  /**
   * Deletes every draft of a session, as when the session is removed or its account signs out.
   */
  removeAllForSession: async (sessionID: string): Promise<void> => {
    try {
      const prefix = ComposerDraftStorageKeys.sessionPrefix(sessionID);
      const keys = (await AsyncStorage.getAllKeys()).filter(key => key.startsWith(prefix));
      if (keys.length > 0) {
        await AsyncStorage.removeMany(keys);
      }
      ComposerDraftImageStorage.removeSessionImages(sessionID);
    } catch (error) {
      logger.error('Failed to delete session drafts', sessionID, error);
    }
  },
};
