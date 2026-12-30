import React, {useMemo} from 'react';
import {StyleSheet} from 'react-native';
import type {SwipeableMethods} from 'react-native-gesture-handler/ReanimatedSwipeable';

import {SwipeableButton} from '#src/Components/Buttons/SwipeableButton';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useUserCacheReducer} from '#src/Hooks/User/useUserCacheReducer';
import {AppPaths} from '#src/Libraries/AppPaths';
import {joinHeaderUserIDs} from '#src/Libraries/Users/UserIDList';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface UserContactSwipeButtonsProps {
  userHeader: UserHeader;
  swipeable: SwipeableMethods;
}

/**
 * The buttons behind a user's row that start something with them. Each opens its screen before closing the row, so the
 * push isn't competing with the row's own close animation; the row is still closed by the time the user navigates back.
 * None of them work during pre-registration, so they show disabled then.
 */
export const UserContactSwipeButtons = ({userHeader, swipeable}: UserContactSwipeButtonsProps) => {
  const {theme} = useAppTheme();
  const openPath = useOpenPath();
  const {primeHeaders} = useUserCacheReducer();
  const {preRegistrationMode} = usePreRegistration();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        // level1/3/5 rather than adjacent levels: Paper's tonal elevation steps are subtle,
        // and adjacent levels (e.g. 3 and 4) read as the same color side by side.
        seamail: {backgroundColor: theme.colors.elevation.level1},
        call: {backgroundColor: theme.colors.elevation.level3},
        event: {backgroundColor: theme.colors.elevation.level5},
      }),
    [theme],
  );

  /** Opens `path` with this user filled in, then closes the row. */
  const open = (path: string) => {
    primeHeaders([userHeader]);
    openPath(path);
    swipeable.close();
  };

  return (
    <>
      <SwipeableButton
        testID={'userListSeamail-button'}
        text={'Seamail'}
        iconName={AppIcons.seamail}
        style={styles.seamail}
        disabled={preRegistrationMode}
        onPress={() => open(AppPaths.seamailCreate({initialUserIDs: joinHeaderUserIDs([userHeader])}))}
      />
      <SwipeableButton
        testID={'userListCall-button'}
        text={'Call'}
        iconName={AppIcons.krakentalkCreate}
        style={styles.call}
        disabled={preRegistrationMode}
        onPress={() => open(AppPaths.krakenTalkCreate({initialUserID: userHeader.userID}))}
      />
      <SwipeableButton
        testID={'userListEvent-button'}
        text={'Event'}
        iconName={AppIcons.eventCreate}
        style={styles.event}
        disabled={preRegistrationMode}
        onPress={() => open(AppPaths.personalEventCreate({initialUserIDs: joinHeaderUserIDs([userHeader])}))}
      />
    </>
  );
};
