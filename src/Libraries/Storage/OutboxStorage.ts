import {File, Paths} from 'expo-file-system';

import {createLogger} from '#src/Libraries/Logger';
import {OutboxFileSchema, type OutboxItem, OutboxItemSchema} from '#src/Libraries/Outbox/OutboxSchema';

const logger = createLogger('OutboxStorage.ts');

/**
 * The outbox file of a session. Lives in the documents directory so the OS cannot evict it.
 */
const getOutboxFile = (sessionID: string) => new File(Paths.document, `outbox-${sessionID}.json`);

/**
 * Sibling temp file used for atomic replacement of the outbox file.
 */
const getTempFile = (sessionID: string) => new File(Paths.document, `outbox-${sessionID}.json.tmp`);

const deleteIfExists = (file: File) => {
  if (file.exists) {
    file.delete();
  }
};

/**
 * File-backed storage of a session's outbox: one JSON file per session. Unlike the query cache this file
 * has no version buster and no maximum age, because losing it loses content the user was told is waiting.
 */
export const OutboxStorage = {
  /**
   * The stored items of a session. An item that no longer matches the schema is dropped on its own, so one
   * bad item cannot take the others with it. A missing or unreadable file reads as empty.
   */
  read: async (sessionID: string): Promise<OutboxItem[]> => {
    try {
      const file = getOutboxFile(sessionID);
      if (!file.exists) {
        return [];
      }
      const parsed = OutboxFileSchema.safeParse(JSON.parse(await file.text()));
      if (!parsed.success) {
        logger.error('Outbox file did not match its schema', sessionID);
        return [];
      }
      const items: OutboxItem[] = [];
      for (const raw of parsed.data.items) {
        const item = OutboxItemSchema.safeParse(raw);
        if (item.success) {
          items.push(item.data);
        } else {
          logger.error('Dropping an outbox item that did not match its schema', sessionID);
        }
      }
      return items;
    } catch (error) {
      logger.error('Failed to read outbox', sessionID, error);
      return [];
    }
  },

  /**
   * Replaces the stored items of a session via a temp file then move, so a mid-write kill cannot leave
   * truncated JSON. The write is awaited before the move, see QueryCacheStorage.
   */
  write: async (sessionID: string, items: OutboxItem[]): Promise<void> => {
    const tmp = getTempFile(sessionID);
    await tmp.write(JSON.stringify({version: 1, items}));
    await tmp.move(getOutboxFile(sessionID), {overwrite: true});
  },

  /**
   * Deletes a session's outbox file and any leftover temp file.
   */
  remove: (sessionID: string): void => {
    deleteIfExists(getOutboxFile(sessionID));
    deleteIfExists(getTempFile(sessionID));
  },
};
