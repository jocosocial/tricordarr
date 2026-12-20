import {useCallback} from 'react';

import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {FezType} from '#src/Enums/FezType';
import {FezVisibility} from '#src/Enums/FezVisibility';
import {FezVisibilityHelpers} from '#src/Helpers/Enums/FezVisibilityHelpers';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {getCorrectedNow} from '#src/Libraries/Time/ClockSkew';
import {getDefaultFormTimes, getFormTimesFromSchedule} from '#src/Libraries/Time/ScheduleFormTime';
import type {FezContentData, FezData, UserHeader} from '#src/Structs/ControllerStructs';
import type {FezFormValues} from '#src/Types/FormValues';

export interface UseFezFormParams {
  /** Cruise day (1-based) for the start date; defaults to the ship's calendar day today when undefined. */
  cruiseDay?: number;
  title?: string;
  info?: string;
  location?: string;
  fezType?: FezType;
  duration?: number | string;
  minCapacity?: number | string;
  maxCapacity?: number | string;
  initialUsers?: UserHeader[];
  /** Defaults to the type's default visibility when undefined. */
  visibility?: FezVisibility;
}

/**
 * Whether these personal event form values can only be saved as a privateEvent, mirroring the
 * Swiftarr rule: a personalEvent has no other participants and can't change from its type's default
 * visibility.
 */
const personalEventRequiresPrivate = (values: FezFormValues): boolean =>
  values.initialUsers.length > 0 || values.visibility === FezVisibility.unlisted;

export interface UseFezFormReturn {
  getInitialValues: (params?: UseFezFormParams) => FezFormValues;
  getInitialValuesFromFez: (fez: FezData) => FezFormValues;
  getInitialValuesFromContent: (content: FezContentData, users: UserHeader[]) => FezFormValues;
  personalEventRequiresPrivate: (values: FezFormValues) => boolean;
}

/**
 * Returns getInitialValues for create flows. Deduplicates cruise date,
 * start time, and capacity/duration defaults used by LfgCreateScreenBase and
 * PersonalEventCreateScreen. Also shares the personal event type rule between the personal event
 * create and edit flows.
 *
 * The date and time on every form are ship wall clock (see `Libraries/Time/ScheduleFormTime`), never the device's
 * zone or hour.
 */
export const useFezForm = (): UseFezFormReturn => {
  const {startDate, cruiseLength, cruiseDayToday} = useCruise();
  const {zones} = useTimeZone();

  const getInitialValues = useCallback(
    (params: UseFezFormParams = {}) => {
      const {
        cruiseDay,
        title = '',
        info = '',
        location = '',
        fezType = FezType.activity,
        duration = 30,
        minCapacity = 0,
        maxCapacity = 0,
        initialUsers = [],
        visibility = FezVisibilityHelpers.getDefault(fezType),
      } = params;
      const defaultTimes = getDefaultFormTimes({
        now: getCorrectedNow(),
        zones,
        cruiseStartDate: startDate,
        cruiseLength,
        cruiseDay,
        cruiseDayToday,
      });
      return {
        title,
        location,
        fezType,
        visibility,
        startDate: defaultTimes.startDate,
        duration: String(duration),
        minCapacity: String(minCapacity),
        maxCapacity: String(maxCapacity),
        info,
        startTime: defaultTimes.startTime,
        initialUsers,
      };
    },
    [startDate, cruiseLength, cruiseDayToday, zones],
  );

  /**
   * Form values for editing a fez. The date and time are the wall clock the ship's clocks read at the start, in the
   * fez's own zone, so saving it unchanged sends back what the server shows.
   */
  const getInitialValuesFromFez = useCallback(
    (fez: FezData) => {
      const times = getFormTimesFromSchedule(fez, zones, getCorrectedNow());
      return {
        title: fez.title,
        location: fez.location,
        fezType: fez.fezType,
        visibility: fez.visibility,
        ...times,
        minCapacity: fez.minParticipants.toString(),
        maxCapacity: fez.maxParticipants.toString(),
        info: fez.info,
        initialUsers: [],
      };
    },
    [zones],
  );

  /**
   * Form values for a create request that was never sent (an outbox item), so it can be reopened. `users`
   * are the headers of the request's `initialUsers`, which holds IDs only. Its times are ship wall clocks; one queued
   * before wall clocks were sent holds instants, which are read in the ship's zone at that instant.
   */
  const getInitialValuesFromContent = useCallback(
    (content: FezContentData, users: UserHeader[]) => {
      const times = getFormTimesFromSchedule(content, zones, getCorrectedNow());
      return {
        title: content.title,
        location: content.location,
        fezType: content.fezType,
        visibility: content.visibility ?? FezVisibilityHelpers.getDefault(content.fezType),
        ...times,
        minCapacity: content.minCapacity.toString(),
        maxCapacity: content.maxCapacity.toString(),
        info: content.info,
        initialUsers: users,
      };
    },
    [zones],
  );

  return {getInitialValues, getInitialValuesFromFez, getInitialValuesFromContent, personalEventRequiresPrivate};
};
