import {useSafeAreaInsets} from 'react-native-safe-area-context';

import {useRailInset} from '#src/Context/Contexts/RailInsetContext';
import {useAvailableWidth} from '#src/Hooks/Layout/useAvailableWidth';
import {getRailWidth} from '#src/Libraries/Layout/NavRail';

/**
 * The width in dp the caller would have if the navigation rail were closed, whether or not it is. Use it to choose an
 * arrangement that must stay the same when the user opens the rail. Sizes still come from `useAvailableWidth`.
 */
export const useWidthBesideClosedRail = (): number => {
  const availableWidth = useAvailableWidth();
  const railInset = useRailInset();
  const {left} = useSafeAreaInsets();
  return railInset === 0
    ? availableWidth
    : availableWidth + railInset - getRailWidth({expanded: false, leftInset: left});
};
