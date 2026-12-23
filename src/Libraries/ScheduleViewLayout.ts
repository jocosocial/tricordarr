/**
 * Which of the schedule's views are on screen. The schedule has three: the list, Your day (the Day Planner's timeline),
 * and Rooms (every event on a grid of rooms by hour). Pure, so the width rules can be tested.
 */

export type ScheduleViewMode = 'list' | 'yourDay' | 'rooms';

/** Width in dp of the Your day panel beside the list. */
export const YOUR_DAY_PANEL_WIDTH = 340;
/** The space beside the rail from which Your day is a panel beside the list. Narrower, it replaces the list. */
export const YOUR_DAY_PANEL_MIN_SPACE = 1000;
/** The space from which the view switch sits beside the day chips. Narrower, it sits under them. */
export const VIEW_SWITCH_BESIDE_MIN_SPACE = 1180;

export interface ScheduleViewLayout {
  /** The list is on screen. */
  showList: boolean;
  /** How Your day is shown: not at all, as a panel beside the list, or in the list's place. */
  yourDay: 'none' | 'panel' | 'full';
  showRooms: boolean;
}

/**
 * Lay out the chosen view in `width` dp (the space beside the rail). Your day needs an account, so without one it falls
 * back to the list.
 */
export const getScheduleViewLayout = ({
  mode,
  width,
  canShowYourDay,
}: {
  mode: ScheduleViewMode;
  width: number;
  canShowYourDay: boolean;
}): ScheduleViewLayout => {
  if (mode === 'rooms') {
    return {showList: false, yourDay: 'none', showRooms: true};
  }
  if (mode === 'yourDay' && canShowYourDay) {
    return width >= YOUR_DAY_PANEL_MIN_SPACE
      ? {showList: true, yourDay: 'panel', showRooms: false}
      : {showList: false, yourDay: 'full', showRooms: false};
  }
  return {showList: true, yourDay: 'none', showRooms: false};
};

/** Whether the view switch fits beside the day chips. */
export const isViewSwitchBeside = (width: number): boolean => width >= VIEW_SWITCH_BESIDE_MIN_SPACE;
