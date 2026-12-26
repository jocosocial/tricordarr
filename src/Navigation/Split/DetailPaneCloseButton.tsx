import {useNavigation} from '@react-navigation/native';
import React, {useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {HEADER_TOUCH_INSET} from '#src/Components/Buttons/MaterialHeaderButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';

/**
 * Closes the detail pane, back to its "nothing selected" message. It takes the place of Back on the pane's first screen,
 * which has no screen beneath it in the pane. Screens opened on top of that one have Back as usual.
 */
export const DetailPaneCloseButton = () => {
  const navigation = useNavigation();
  const {styleDefaults} = useStyles();
  const styles = useMemo(
    () => StyleSheet.create({container: {marginRight: styleDefaults.marginSize * 1.5 - HEADER_TOUCH_INSET}}),
    [styleDefaults.marginSize],
  );

  const onPress = useCallback(() => {
    // A second tap while the screen is leaving must not go back again, past the list.
    if (navigation.isFocused()) {
      navigation.goBack();
    }
  }, [navigation]);

  return (
    <View style={styles.container}>
      <MaterialHeaderButtons left>
        <Item title={'Close'} iconName={AppIcons.close} onPress={onPress} testID={'detailPaneClose-headerButton'} />
      </MaterialHeaderButtons>
    </View>
  );
};
