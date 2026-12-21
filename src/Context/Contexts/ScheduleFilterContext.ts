import {createContext, type Dispatch, type SetStateAction, useContext} from 'react';

import type {AgeRatingFilterKey} from '#src/Enums/AgeRating';
import type {ScheduleSourceKey} from '#src/Enums/ScheduleSource';
import type {ShutternautFilterKey} from '#src/Enums/ShutternautFilter';
import type {ScheduleFilterSettings} from '#src/Types';

interface ScheduleFilterContextType {
  eventSources: ScheduleSourceKey[];
  setEventSources: Dispatch<SetStateAction<ScheduleSourceKey[]>>;
  /** Adds the source if it isn't selected, removes it (and its refinements) if it is. */
  toggleEventSource: (source: ScheduleSourceKey) => void;
  eventTypeFilter: string;
  setEventTypeFilter: Dispatch<SetStateAction<string>>;
  eventFavoriteFilter: boolean;
  setEventFavoriteFilter: Dispatch<SetStateAction<boolean>>;
  eventShutternautFilter: ShutternautFilterKey | undefined;
  setEventShutternautFilter: Dispatch<SetStateAction<ShutternautFilterKey | undefined>>;
  eventAgeRatingFilter: AgeRatingFilterKey | undefined;
  setEventAgeRatingFilter: Dispatch<SetStateAction<AgeRatingFilterKey | undefined>>;
  /** `LocationData.displayName` of the venue Official Events are narrowed to. Empty means any venue. */
  eventLocationFilter: string;
  setEventLocationFilter: Dispatch<SetStateAction<string>>;
  eventPersonalUnreadFilter: boolean;
  setEventPersonalUnreadFilter: Dispatch<SetStateAction<boolean>>;
  scheduleFilterSettings: ScheduleFilterSettings;
  /** True if any source or refinement has been explicitly selected. */
  anyScheduleFilterActive: boolean;
  /** Resets every filter to its default (no explicit sources, no refinements). */
  clearScheduleFilters: () => void;
}

export const ScheduleFilterContext = createContext(<ScheduleFilterContextType>{});

export const useScheduleFilter = () => useContext(ScheduleFilterContext);
