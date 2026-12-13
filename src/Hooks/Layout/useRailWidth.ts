import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {getRailWidth} from '#src/Libraries/Layout/NavRail';

/**
 * The navigation rail's settled width in dp: collapsed or expanded (the persisted toggle) plus the left safe-area
 * inset, or 0 on any chrome without a rail. It jumps to the new value when the toggle flips; the rail itself animates
 * towards it, so this is the width content should be laid out for.
 */
export const useRailWidth = (): number => {
  const navChrome = useNavChrome();
  const {railExpanded} = useDrawer();
  const insets = useSafeAreaInsets();
  return navChrome === 'rail' ? getRailWidth({expanded: railExpanded ?? false, leftInset: insets.left}) : 0;
};
