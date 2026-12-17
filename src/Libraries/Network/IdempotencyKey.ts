import type {FezContentData, PostContentData} from '#src/Structs/ControllerStructs';

/** Remembers one idempotency key for the content it was minted for. */
export interface IdempotencyKeyTracker {
  /** Returns the remembered key when `fingerprint` matches the remembered one, otherwise mints and remembers a new key. */
  keyFor: (fingerprint: string) => string;
  /** Forgets the remembered key, so the next `keyFor` mints a new one. */
  clear: () => void;
}

/**
 * Builds a tracker that hands out the same idempotency key for as long as the same content is sent, and a new key
 * as soon as the content changes. The generator is injected so this module stays free of the ESM-only `uuid`
 * package and can be unit-tested.
 */
export const createIdempotencyKeyTracker = (generate: () => string): IdempotencyKeyTracker => {
  let remembered: {fingerprint: string; key: string} | undefined;

  const keyFor = (fingerprint: string): string => {
    if (remembered && remembered.fingerprint === fingerprint) {
      return remembered.key;
    }
    const key = generate();
    remembered = {fingerprint, key};
    return key;
  };

  const clear = () => {
    remembered = undefined;
  };

  return {keyFor, clear};
};

/**
 * Describes "this content going to this parent" as a string, so two sends can be compared for equality. Any
 * `idempotencyKey` on the input is ignored, and the result does not depend on the key order of the input.
 */
export const getPostContentFingerprint = (parentID: string, postData: PostContentData): string => {
  return JSON.stringify([
    parentID,
    postData.text,
    postData.images,
    postData.postAsModerator,
    postData.postAsTwitarrTeam,
    postData.postAsCommunitySupport,
  ]);
};

/**
 * Describes a chat, LFG or private event to be created as a string, so two creates can be compared for
 * equality. Every field of the request counts, because the server only compares some of them: a retry that
 * reused a key after, say, the start time changed would get the original back unchanged. Any
 * `idempotencyKey` on the input is ignored.
 */
export const getFezContentFingerprint = (content: FezContentData): string => {
  return JSON.stringify([
    content.fezType,
    content.visibility,
    content.title,
    content.info,
    content.startTime,
    content.endTime,
    content.location,
    content.minCapacity,
    content.maxCapacity,
    content.initialUsers,
    content.createdByModerator,
    content.createdByTwitarrTeam,
    content.createdByCommunitySupport,
    content.firstPost ? getPostContentFingerprint('', content.firstPost) : undefined,
  ]);
};
