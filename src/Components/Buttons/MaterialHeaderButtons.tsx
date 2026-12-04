import {StyleSheet} from 'react-native';
import {HeaderButtons, type HeaderButtonsProps} from 'react-navigation-header-buttons';

import {MaterialHeaderButton} from '#src/Components/Buttons/MaterialHeaderButton';

/**
 * Wrapper around HeaderButtons that applies reduced spacing between buttons.
 * The default spacing in react-navigation-header-buttons is 24px on iOS.
 */
export const MaterialHeaderButtons = (props: Omit<HeaderButtonsProps, 'HeaderButtonComponent'>) => {
  const styles = StyleSheet.create({
    headerButtons: {
      // I don't love what iOS does with the title in the middle of the header.
      // Defaults are 18 Android, 24 iOS. The latter is way too big.
      columnGap: 16,
      ...StyleSheet.flatten(props.style),
    },
  });

  return <HeaderButtons {...props} HeaderButtonComponent={MaterialHeaderButton} style={styles.headerButtons} />;
};
