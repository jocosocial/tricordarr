jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {getItem: jest.fn(), setItem: jest.fn(), removeItem: jest.fn()},
}));

jest.mock('react-native-device-info', () => ({
  __esModule: true,
  default: {getVersion: () => '1.0.0', getBuildNumber: () => '1'},
}));

jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));

import {
  applyAccountTodayPatch,
  defaultAccountToday,
  isTodayCardVisible,
  reviveAccountToday,
} from '#src/Libraries/AppConfig';

describe('Today card settings', () => {
  it('shows every card by default', () => {
    expect(isTodayCardVisible(defaultAccountToday(), 'header', 1000)).toBe(true);
  });

  it('hides a card hidden for good, whatever the time', () => {
    const today = applyAccountTodayPatch(defaultAccountToday(), {hidden: {dailyTheme: true}});
    expect(isTodayCardVisible(today, 'dailyTheme', 1000)).toBe(false);
    expect(isTodayCardVisible(today, 'header', 1000)).toBe(true);
  });

  it('hides a snoozed card until the deadline, then shows it again', () => {
    const today = applyAccountTodayPatch(defaultAccountToday(), {snoozedUntil: {dailyTheme: 5000}});
    expect(isTodayCardVisible(today, 'dailyTheme', 4999)).toBe(false);
    expect(isTodayCardVisible(today, 'dailyTheme', 5000)).toBe(true);
  });

  it('clears a snooze when it is patched to undefined, and does not mutate the original', () => {
    const original = applyAccountTodayPatch(defaultAccountToday(), {snoozedUntil: {dailyTheme: 5000}});
    const cleared = applyAccountTodayPatch(original, {snoozedUntil: {dailyTheme: undefined}});
    expect(isTodayCardVisible(cleared, 'dailyTheme', 1000)).toBe(true);
    expect(original.snoozedUntil.dailyTheme).toBe(5000);
  });

  it('replaces the dismissed announcement list and keeps it when other fields change', () => {
    const dismissed = applyAccountTodayPatch(defaultAccountToday(), {dismissedAnnouncements: [3, 7]});
    expect(applyAccountTodayPatch(dismissed, {hidden: {header: true}}).dismissedAnnouncements).toEqual([3, 7]);
    expect(applyAccountTodayPatch(dismissed, {dismissedAnnouncements: [7]}).dismissedAnnouncements).toEqual([7]);
  });

  it('revives an account saved before Today settings existed', () => {
    expect(reviveAccountToday(undefined)).toEqual(defaultAccountToday());
    expect(reviveAccountToday({hidden: {moderator: true}}).snoozedUntil).toEqual({});
    expect(reviveAccountToday({hidden: {}, snoozedUntil: {}} as never).dismissedAnnouncements).toEqual([]);
  });
});
