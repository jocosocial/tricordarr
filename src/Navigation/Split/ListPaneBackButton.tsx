import {CommonActions, useNavigation, useRoute} from '@react-navigation/native';
import React, {useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {HeaderBackButton} from '#src/Components/Buttons/HeaderButtons/HeaderBackButton';
import {HEADER_TOUCH_INSET} from '#src/Components/Buttons/MaterialHeaderButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {closeListRoute} from '#src/Navigation/Split/PaneModel';
import {useIsListRoute} from '#src/Navigation/Split/Panes';

/**
 * Back in the list pane. The stock header Back ignores a tap when its screen is not the focused route, and the list pane's
 * screen is not once something is open in the detail pane. This one takes its own screen out of the history wherever it
 * is in it, so the open detail stays open. It has no Back to show at the first list screen.
 */
export const ListPaneBackButton = () => {
  const navigation = useNavigation();
  const route = useRoute();
  const isList = useIsListRoute();
  const {styleDefaults} = useStyles();
  const styles = useMemo(
    () => StyleSheet.create({container: {marginRight: styleDefaults.marginSize * 1.5 - HEADER_TOUCH_INSET}}),
    [styleDefaults.marginSize],
  );

  const onPress = useCallback(() => {
    navigation.dispatch(state => {
      const routes = closeListRoute(state.routes, route.key, isList);
      return CommonActions.reset({...state, routes, index: routes.length - 1});
    });
  }, [isList, navigation, route.key]);

  return (
    <View style={styles.container}>
      <MaterialHeaderButtons left>
        <HeaderBackButton onPress={onPress} title={''} />
      </MaterialHeaderButtons>
    </View>
  );
};
