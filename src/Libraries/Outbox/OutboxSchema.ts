import {z} from 'zod';

import {FezContentDataSchema, UserHeaderSchema} from '#src/Structs/ControllerStructs';

/**
 * Where an outbox item stands. `queued` items are sent automatically, `sending` is the one in flight,
 * `draft` items wait for the user, and `needsReview` items were refused or gave up and wait for the user too.
 */
export const OutboxItemStateSchema = z.enum(['queued', 'sending', 'draft', 'needsReview']);
export type OutboxItemState = z.infer<typeof OutboxItemStateSchema>;

/**
 * Why the last send of an item did not finish. `rejected` and `conflict` are answers from the server;
 * `transient` covers a network error, timeout or 5XX, where the server may or may not have acted.
 */
export const OutboxErrorSchema = z.object({
  kind: z.enum(['rejected', 'conflict', 'transient']),
  status: z.number().optional(),
  reason: z.string(),
  at: z.string(),
});
export type OutboxError = z.infer<typeof OutboxErrorSchema>;

const outboxItemBase = {
  id: z.string(),
  state: OutboxItemStateSchema,
  /** Sent with every attempt so the server can recognise a retry. Replaced only when the content changes. */
  idempotencyKey: z.string(),
  /** Sends started, ever. */
  attempts: z.number(),
  /** Transient failures in a row. Drives the retry delay. */
  transientFailures: z.number(),
  /** 5XX answers in a row. Enough of them and the item stops retrying on its own. */
  serverErrors: z.number(),
  /**
   * True once a send started and no definite answer came back, so the content may already be on the server.
   * Such an item must be re-sent with the same key and must not be edited.
   */
  outcomeUnknown: z.boolean(),
  lastError: OutboxErrorSchema.optional(),
  /** ISO8601. A queued item is not sent before this. */
  nextAttemptAt: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
};

/**
 * A chat waiting to be created: a Seamail, an LFG or a private event, told apart by `body.fezType`. `body`
 * is the exact request; `users` are the headers of `body.initialUsers`, kept so the form can be rebuilt
 * without the server. `forUser` is set when the chat is created as a privileged user ('TwitarrTeam',
 * 'moderator', 'CommunitySupport'), so only that user's cached lists receive it.
 */
export const FezCreateOutboxItemSchema = z.object({
  ...outboxItemBase,
  kind: z.literal('fezCreate'),
  body: FezContentDataSchema,
  users: z.array(UserHeaderSchema),
  forUser: z.string().optional(),
});
export type FezCreateOutboxItem = z.infer<typeof FezCreateOutboxItemSchema>;

/**
 * Content the user made that the server does not have yet. One member per content type, told apart by `kind`.
 */
export const OutboxItemSchema = z.discriminatedUnion('kind', [FezCreateOutboxItemSchema]);
export type OutboxItem = z.infer<typeof OutboxItemSchema>;
export type OutboxItemKind = OutboxItem['kind'];

/**
 * A session's outbox as stored on disk.
 */
export const OutboxFileSchema = z.object({
  version: z.literal(1),
  items: z.array(z.unknown()),
});
