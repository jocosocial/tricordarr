import {useMemo} from 'react';

import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';

export type NavChrome = 'bottomBar' | 'rail' | 'railExpanded';

export interface ShellLayout {
  navChrome: NavChrome;
  contentColumn: 'none' | 'reading' | 'wide';
  /** Master/detail panes (Phase 4). Nothing consumes this yet. */
  supportsSplitView: boolean;
}

/**
 * Shell-level layout decisions derived from the form factor, so screens consume decisions
 * rather than width thresholds. A rotated phone never gets a rail: rail chrome requires
 * a tablet device in addition to the width class.
 */
export const useShellLayout = (): ShellLayout => {
  const {widthClass, isTabletDevice} = useFormFactor();

  return useMemo(() => {
    const navChrome: NavChrome =
      isTabletDevice && widthClass === 'expanded'
        ? 'railExpanded'
        : isTabletDevice && widthClass === 'medium'
          ? 'rail'
          : 'bottomBar';
    return {
      navChrome,
      contentColumn: widthClass === 'compact' ? 'none' : 'reading',
      supportsSplitView: isTabletDevice && widthClass === 'expanded',
    };
  }, [widthClass, isTabletDevice]);
};
