import {usePrivilegedBadgeCounts} from '#src/Hooks/UI/usePrivilegedBadgeCounts';
import {shouldShowRailAlertDot} from '#src/Libraries/Drawer/DrawerBadges';

/** Whether the rail hamburger shows its empty alert dot: any privileged badge is non-zero. */
export const useRailAlertDot = (): boolean => shouldShowRailAlertDot(usePrivilegedBadgeCounts());
