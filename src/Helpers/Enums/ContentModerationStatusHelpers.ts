import {ContentModerationStatus} from '#src/Enums/ContentModerationStatus';

/**
 * Path parameter used by `POST /api/v3/mod/.../setstate/:state`.
 * Auto-quarantined cannot be set by mods; `modReviewed` is sent as `reviewed`.
 */
const getApiParameter = (status: ContentModerationStatus): string => {
  switch (status) {
    case ContentModerationStatus.modReviewed:
      return 'reviewed';
    case ContentModerationStatus.normal:
      return 'normal';
    case ContentModerationStatus.quarantined:
      return 'quarantined';
    case ContentModerationStatus.locked:
      return 'locked';
    case ContentModerationStatus.autoQuarantined:
      return 'quarantined';
  }
};

/**
 * States a moderator may apply. Auto-quarantined is server-only.
 */
const settableStates: ContentModerationStatus[] = [
  ContentModerationStatus.normal,
  ContentModerationStatus.quarantined,
  ContentModerationStatus.modReviewed,
  ContentModerationStatus.locked,
];

/**
 * User-facing label for a moderation status.
 */
const getLabel = (status?: ContentModerationStatus): string => {
  switch (status) {
    case ContentModerationStatus.normal:
      return 'Normal';
    case ContentModerationStatus.autoQuarantined:
      return 'Auto-Quarantined';
    case ContentModerationStatus.quarantined:
      return 'Quarantined';
    case ContentModerationStatus.modReviewed:
      return 'Moderator Reviewed';
    case ContentModerationStatus.locked:
      return 'Locked';
    default:
      return status ?? 'Unknown';
  }
};

/**
 * Menu label including Swiftarr's parenthetical on reviewed.
 */
const getActionLabel = (status: ContentModerationStatus): string => {
  if (status === ContentModerationStatus.modReviewed) {
    return 'Moderator Reviewed (looks good)';
  }
  return getLabel(status);
};

/**
 * FALSE when the content is hidden from non-moderator users.
 */
const showsContent = (status: ContentModerationStatus): boolean => {
  return status !== ContentModerationStatus.autoQuarantined && status !== ContentModerationStatus.quarantined;
};

/**
 * API parameters, labels, and visibility rules for content moderation states.
 */
export const ContentModerationStatusHelpers = {
  getApiParameter,
  settableStates,
  getLabel,
  getActionLabel,
  showsContent,
} as const;
