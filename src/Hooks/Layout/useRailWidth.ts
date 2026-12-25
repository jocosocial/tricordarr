import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {getRailWidth} from '#src/Libraries/Layout/NavRail';

/**
 * The width in dp the navigation rail takes beside the content, with the left safe-area inset, or 0 on any chrome
 * without a rail. It is the collapsed width even while the rail is open, because the open rail covers the content and
 * must never change its layout.
 */
export const useRailWidth = (): number => {
  const navChrome = useNavChrome();
  const insets = useSafeAreaInsets();
  return navChrome === 'rail' ? getRailWidth({expanded: false, leftInset: insets.left}) : 0;
};
