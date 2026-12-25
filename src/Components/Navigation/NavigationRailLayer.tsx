import React, {type PropsWithChildren} from 'react';
import {View} from 'react-native';

import {AppNavigationRail} from '#src/Components/Navigation/AppNavigationRail';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {CappedTextScope} from '#src/Context/Providers/CappedTextScope';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';

/**
 * Draws the navigation rail on top of the tab navigator (`children`), so it can widen over the screens. On a chrome
 * without a rail it adds nothing. While the rail is open, screen readers don't see the screens it covers.
 */
export const NavigationRailLayer = ({children}: PropsWithChildren) => {
  const navChrome = useNavChrome();
  const {drawerOpen} = useDrawer();
  const {commonStyles} = useStyles();
  const hasRail = navChrome === 'rail';
  const isCovered = hasRail && drawerOpen;

  return (
    <View style={commonStyles.flex}>
      <View
        style={commonStyles.flex}
        collapsable={false}
        accessibilityElementsHidden={isCovered}
        importantForAccessibility={isCovered ? 'no-hide-descendants' : 'auto'}>
        {children}
      </View>
      {hasRail && (
        <CappedTextScope>
          <AppNavigationRail />
        </CappedTextScope>
      )}
    </View>
  );
};
