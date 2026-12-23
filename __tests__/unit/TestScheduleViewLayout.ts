import {getScheduleViewLayout, isViewSwitchBeside} from '#src/Libraries/ScheduleViewLayout';

describe('getScheduleViewLayout', () => {
  it('shows only the list in the list view', () => {
    expect(getScheduleViewLayout({mode: 'list', width: 1200, canShowYourDay: true})).toEqual({
      showList: true,
      yourDay: 'none',
      showRooms: false,
    });
  });

  it('puts Your day beside the list from 1000 wide', () => {
    expect(getScheduleViewLayout({mode: 'yourDay', width: 1000, canShowYourDay: true})).toEqual({
      showList: true,
      yourDay: 'panel',
      showRooms: false,
    });
  });

  it('replaces the list with Your day when narrower', () => {
    expect(getScheduleViewLayout({mode: 'yourDay', width: 999, canShowYourDay: true})).toEqual({
      showList: false,
      yourDay: 'full',
      showRooms: false,
    });
  });

  it('falls back to the list for Your day without an account', () => {
    expect(getScheduleViewLayout({mode: 'yourDay', width: 1200, canShowYourDay: false}).yourDay).toBe('none');
    expect(getScheduleViewLayout({mode: 'yourDay', width: 1200, canShowYourDay: false}).showList).toBe(true);
  });

  it('shows Rooms alone at any width', () => {
    for (const width of [700, 1300]) {
      expect(getScheduleViewLayout({mode: 'rooms', width, canShowYourDay: true})).toEqual({
        showList: false,
        yourDay: 'none',
        showRooms: true,
      });
    }
  });
});

describe('isViewSwitchBeside', () => {
  it('flips at 1000', () => {
    expect(isViewSwitchBeside(1180)).toBe(true);
    expect(isViewSwitchBeside(1179)).toBe(false);
  });
});
