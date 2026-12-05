import {StyleSheet} from 'react-native';
import {HeaderButtons, type HeaderButtonsProps} from 'react-navigation-header-buttons';

import {HeaderButtonAlignContext, MaterialHeaderButton} from '#src/Components/Buttons/MaterialHeaderButton';

/**
 * Wrapper around HeaderButtons that applies reduced spacing between buttons.
 * The default spacing in react-navigation-header-buttons is 24px on iOS.
 */
export const MaterialHeaderButtons = (props: Omit<HeaderButtonsProps, 'HeaderButtonComponent'>) => {
  const styles = StyleSheet.create({
    headerButtons: {
      // I don't love what iOS does with the title in the middle of the header.
      // Defaults are 18 Android, 24 iOS. The latter is way too big. Each button is already padded out to the minimum
      // touch target (see MaterialHeaderButton), which provides the visual space between icons.
      columnGap: 0,
      ...StyleSheet.flatten(props.style),
    },
  });

  // The left group sits against the left screen edge; every other group is on the right.
  return (
    <HeaderButtonAlignContext.Provider value={props.left ? 'flex-start' : 'flex-end'}>
      <HeaderButtons {...props} HeaderButtonComponent={MaterialHeaderButton} style={styles.headerButtons} />
    </HeaderButtonAlignContext.Provider>
  );
};
