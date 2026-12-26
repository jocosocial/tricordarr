import {useOpenDetailID} from '#src/Navigation/Split/useOpenDetailID';

/** The screens an item of a schedule opens, and the param of each that says which item. */
const ITEM_SCREENS = {
  EventScreen: 'eventID',
  LfgScreen: 'fezID',
  PersonalEventScreen: 'eventID',
} as const;

/**
 * The ID, in lowercase, of the event, LFG or private event open in the pane beside the calling screen, so its card can be
 * marked. Undefined while nothing is open there. See `useOpenDetailID`.
 */
export const useOpenScheduleItemID = (): string | undefined => useOpenDetailID(ITEM_SCREENS);
