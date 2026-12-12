import type {WidthClass} from '#src/Libraries/Layout/FormFactor';
import {getShellLayout} from '#src/Libraries/Layout/ShellLayout';

const layout = (widthClass: WidthClass, isTabletDevice: boolean) => getShellLayout({widthClass, isTabletDevice});

describe('getShellLayout navChrome', () => {
  it('is the bottom bar on compact, whatever the device', () => {
    expect(layout('compact', false).navChrome).toBe('bottomBar');
    expect(layout('compact', true).navChrome).toBe('bottomBar');
  });

  it('is the rail on medium and expanded tablet devices', () => {
    expect(layout('medium', true).navChrome).toBe('rail');
    expect(layout('expanded', true).navChrome).toBe('rail');
  });

  it('keeps a wide phone (landscape Pro Max) on the bottom bar', () => {
    expect(layout('medium', false).navChrome).toBe('bottomBar');
    expect(layout('expanded', false).navChrome).toBe('bottomBar');
  });

  it('never yields an expanded rail from width', () => {
    for (const widthClass of ['compact', 'medium', 'expanded'] as const) {
      expect(['bottomBar', 'rail']).toContain(layout(widthClass, true).navChrome);
    }
  });
});

describe('getShellLayout contentColumn', () => {
  it.each([
    ['compact', 'none'],
    ['medium', 'reading'],
    ['expanded', 'wide'],
  ] as const)('is %s -> %s', (widthClass, expected) => {
    expect(layout(widthClass, true).contentColumn).toBe(expected);
  });
});

describe('getShellLayout supportsSplitView', () => {
  it('needs an expanded tablet device', () => {
    expect(layout('expanded', true).supportsSplitView).toBe(true);
    expect(layout('expanded', false).supportsSplitView).toBe(false);
    expect(layout('medium', true).supportsSplitView).toBe(false);
  });
});
