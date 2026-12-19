import type {QueryKey} from '@tanstack/react-query';

import type {ModerationSetStatePath} from '#src/Queries/Moderation/ModerationMutations';
import type {
  FezModerationData,
  FezPostModerationData,
  ForumModerationData,
  ForumPostModerationData,
  ProfileModerationData,
  QuartermasterModerationData,
} from '#src/Structs/ControllerStructs';

/**
 * True when the reports screen should show closed groups. Accepts boolean params and deep-link strings.
 */
export const isClosedReportsParam = (closed?: boolean | string): boolean => {
  return closed === true || closed === 'closed' || closed === 'true';
};

/**
 * Union of per-content moderation payloads that support Set State.
 */
export type ModeratedContentData =
  | ForumPostModerationData
  | ForumModerationData
  | FezModerationData
  | FezPostModerationData
  | ProfileModerationData
  | QuartermasterModerationData;

/**
 * Set-state path, content ID, and moderation cache keys derived from a moderate-screen payload.
 */
export interface ModerationStateContext {
  path: ModerationSetStatePath;
  contentID: string;
  cacheKeys: QueryKey[];
  isDeleted: boolean;
}
