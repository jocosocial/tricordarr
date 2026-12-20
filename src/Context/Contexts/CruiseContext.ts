import {createContext, useContext} from 'react';

import type {CruiseDayData} from '#src/Types';

export interface CruiseContextType {
  /** Midnight in the port zone on embarkation day. */
  startDate: Date;
  /** Midnight in the port zone on the last day of the sailing. */
  endDate: Date;
  cruiseLength: number;
  /** The zone `startDate`, `endDate` and each of `cruiseDays` are midnight in. Format them in it. */
  portTimeZoneID: string;
  cruiseDayIndex: number;
  daysSince: number;
  cruiseDays: CruiseDayData[];
  cruiseDayToday: number;
  adjustedCruiseDayToday: number;
  adjustedCruiseDayIndex: number;
}

export const CruiseContext = createContext({} as CruiseContextType);

export const useCruise = () => useContext(CruiseContext);
