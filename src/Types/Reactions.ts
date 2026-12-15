import type {FezData, FezPostData, PostData} from '#src/Structs/ControllerStructs';

/**
 * The post a reaction applies to. Forum and chat posts react through different endpoints and
 * caches, so the reaction UI takes one of these rather than existing twice.
 */
export type ReactionTarget =
  | {kind: 'forumPost'; post: PostData; forumID?: string}
  /** `fez` is optional because some screens show a chat post without its chat. */
  | {kind: 'fezPost'; post: FezPostData; fez?: FezData};

/** Whether a reaction request adds the user's reaction or removes it. */
export type ReactionAction = 'create' | 'delete';
