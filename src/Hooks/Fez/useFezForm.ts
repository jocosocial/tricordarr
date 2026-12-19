import {differenceInMinutes} from 'date-fns';
import {useCallback} from 'react';

import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {FezType} from '#src/Enums/FezType';
import {FezVisibility} from '#src/Enums/FezVisibility';
import {FezVisibilityHelpers} from '#src/Helpers/Enums/FezVisibilityHelpers';
import {getApparentCruiseDate} from '#src/Libraries/DateTime';
import type {FezContentData, FezData, UserHeader} from '#src/Structs/ControllerStructs';
import type {FezFormValues} from '#src/Types/FormValues';

export interface UseFezFormParams {
  /** Cruise day for start date; defaults to adjusted cruise day today when undefined. */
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

const defaultStartTime = () => ({
  hours: new Date().getHours() + 1,
  minutes: 0,
});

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
 */
export const useFezForm = (): UseFezFormReturn => {
  const {startDate, adjustedCruiseDayToday} = useCruise();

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
      const effectiveCruiseDay = cruiseDay !== undefined ? cruiseDay : adjustedCruiseDayToday;
      return {
        title,
        location,
        fezType,
        visibility,
        startDate: getApparentCruiseDate(startDate, effectiveCruiseDay),
        duration: String(duration),
        minCapacity: String(minCapacity),
        maxCapacity: String(maxCapacity),
        info,
        startTime: defaultStartTime(),
        initialUsers,
      };
    },
    [startDate, adjustedCruiseDayToday],
  );

  const getInitialValuesFromFez = useCallback((fez: FezData) => {
    const fezStartDate = new Date(fez.startTime || new Date());
    const fezEndDate = new Date(fez.endTime || new Date());
    const durationMinutes = differenceInMinutes(fezEndDate, fezStartDate);
    return {
      title: fez.title,
      location: fez.location,
      fezType: fez.fezType,
      visibility: fez.visibility,
      startDate: fezStartDate,
      duration: durationMinutes.toString(),
      minCapacity: fez.minParticipants.toString(),
      maxCapacity: fez.maxParticipants.toString(),
      info: fez.info,
      startTime: {hours: fezStartDate.getHours(), minutes: fezStartDate.getMinutes()},
      initialUsers: [],
    };
  }, []);

  /**
   * Form values for a create request that was never sent (an outbox item), so it can be reopened. `users`
   * are the headers of the request's `initialUsers`, which holds IDs only.
   */
  const getInitialValuesFromContent = useCallback((content: FezContentData, users: UserHeader[]) => {
    const contentStartDate = new Date(content.startTime || new Date());
    const contentEndDate = new Date(content.endTime || new Date());
    return {
      title: content.title,
      location: content.location,
      fezType: content.fezType,
      visibility: content.visibility ?? FezVisibilityHelpers.getDefault(content.fezType),
      startDate: contentStartDate,
      duration: differenceInMinutes(contentEndDate, contentStartDate).toString(),
      minCapacity: content.minCapacity.toString(),
      maxCapacity: content.maxCapacity.toString(),
      info: content.info,
      startTime: {hours: contentStartDate.getHours(), minutes: contentStartDate.getMinutes()},
      initialUsers: users,
    };
  }, []);

  return {getInitialValues, getInitialValuesFromFez, getInitialValuesFromContent, personalEventRequiresPrivate};
};
