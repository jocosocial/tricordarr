import type {FezType} from '#src/Enums/FezType';
import {FezVisibility} from '#src/Enums/FezVisibility';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';

/**
 * Human-readable label for a visibility value. Returns undefined for an absent value so
 * callers can omit the field entirely rather than render "Unknown".
 */
const getLabel = (visibility?: FezVisibility): string | undefined => {
  switch (visibility) {
    case FezVisibility.private:
      return 'Private';
    case FezVisibility.public:
      return 'Public';
    case FezVisibility.unlisted:
      return 'Unlisted';
    default:
      return undefined;
  }
};

/**
 * The visibility a fez of the given type gets unless explicitly overridden.
 * Mirrors FezVisibility.defaultVisibility(for:) upstream.
 */
const getDefault = (fezType: FezType): FezVisibility =>
  FezTypeHelpers.isLFGType(fezType) ? FezVisibility.public : FezVisibility.private;

/**
 * TRUE when visibility is user-meaningful for this Fez type. Every type other than
 * privateEvent has a fixed visibility that the server will not let you change, so we
 * only surface it for private/personal events.
 */
const isMeaningful = (fezType: FezType): boolean => FezTypeHelpers.isPrivateEventType(fezType);

/**
 * Labels and per-type defaults for Fez visibility.
 */
export const FezVisibilityHelpers = {
  getLabel,
  getDefault,
  isMeaningful,
} as const;
