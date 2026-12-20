import type {Moment} from 'moment-timezone';
import {createContext, useContext} from 'react';

export interface TimeContextType {
  /** Whether the timezone warnings should be shown. */
  showTimeZoneWarning: boolean;
  /** Whether the device clock warning should be shown. */
  showClockWarning: boolean;
  /** Server time minus device time in milliseconds, once measured. */
  clockSkewMs?: number;
  /**
   * Return a moment in the boat's timezone, adjusted for the server's day boundary hour.
   * Subtracts that many hours so that timestamps between midnight and the boundary
   * (3:00 AM by default) are grouped with the previous day.
   */
  getAdjustedMoment: (timestamp: string) => Moment;
}

export const TimeContext = createContext({} as TimeContextType);

export const useTime = () => useContext(TimeContext);
