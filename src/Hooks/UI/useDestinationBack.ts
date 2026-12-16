import {CommonActions, useFocusEffect} from '@react-navigation/native';
import {useCallback} from 'react';
import {BackHandler} from 'react-native';

import {useTabBarPropsRef} from '#src/Context/Contexts/TabBarPropsContext';
import {getDestinationBackAction} from '#src/Libraries/Drawer/Destinations';
import {BottomTabComponents} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';

/**
 * Back from the root screen of a drawer destination's tab, as a function: it goes back at the tab level, to the tab the
 * user came from under `TAB_BACK_BEHAVIOR`, or to Today when the tab has nothing to go back to (an app that started in
 * the destination). Call it from the destination root's header Back arrow.
 *
 * While the calling screen is focused it also takes over the Android hardware Back, so Back and the arrow are the same
 * action even where React Navigation's own tab back would have nothing to pop and exit the app. Use it only on a
 * destination's root screen: on a deeper screen Back must pop that screen's stack first.
 */
export const useDestinationBack = () => {
  const tabBarPropsRef = useTabBarPropsRef();

  const goBack = useCallback(() => {
    const tabBarProps = tabBarPropsRef.current;
    if (!tabBarProps) {
      return;
    }
    const {navigation, state} = tabBarProps;
    if (getDestinationBackAction(state.history.length) === 'goBack') {
      navigation.dispatch({...CommonActions.goBack(), target: state.key});
    } else {
      navigation.dispatch({...CommonActions.navigate(BottomTabComponents.homeTab), target: state.key});
    }
  }, [tabBarPropsRef]);

  useFocusEffect(
    useCallback(() => {
      const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
        goBack();
        return true;
      });
      return () => subscription.remove();
    }, [goBack]),
  );

  return goBack;
};
