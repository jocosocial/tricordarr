import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {HeaderBackButton} from '#src/Components/Buttons/HeaderButtons/HeaderBackButton';
import {HEADER_TOUCH_INSET} from '#src/Components/Buttons/MaterialHeaderButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {useDestinationBack} from '#src/Hooks/UI/useDestinationBack';
import {navChromeHasBottomBar} from '#src/Libraries/Layout/ShellLayout';

/**
 * The header left button of a drawer destination's root screen. On the bottom bar chrome it is a Back arrow that goes
 * back at the tab level (`useDestinationBack`), in place of the hamburger: the drawer is reached from the main tabs,
 * and Back returns there. The rail chrome has no header button (its hamburger is in the rail), but the hardware Back
 * still follows `useDestinationBack`.
 */
export const DestinationRootBackButton = () => {
  const {styleDefaults} = useStyles();
  const navChrome = useNavChrome();
  const goBack = useDestinationBack();

  // The same gap to the title as the drawer's own back button (DrawerProvider).
  const styles = useMemo(
    () => StyleSheet.create({container: {marginRight: styleDefaults.marginSize * 1.5 - HEADER_TOUCH_INSET}}),
    [styleDefaults.marginSize],
  );

  if (!navChromeHasBottomBar(navChrome)) {
    return null;
  }
  return (
    <View style={styles.container}>
      <MaterialHeaderButtons left>
        <HeaderBackButton onPress={goBack} />
      </MaterialHeaderButtons>
    </View>
  );
};

/** The `headerLeft` of a destination's root screen. */
export const renderRootBackButton = () => <DestinationRootBackButton />;
