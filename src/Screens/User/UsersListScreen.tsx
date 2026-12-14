import type {StackNavigationProp, StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {UserListFAB} from '#src/Components/Buttons/FloatingActionButtons/UserListFAB';
import {UserListSelectionHeaderButtons} from '#src/Components/Buttons/HeaderButtons/UserListSelectionHeaderButtons';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {SelectionButtons} from '#src/Components/Buttons/SegmentedButtons/SelectionButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {UserFlatList} from '#src/Components/Lists/User/UserFlatList';
import {UserListHeader} from '#src/Components/Lists/User/UserListHeader';
import {AppView} from '#src/Components/Views/AppView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSelectable} from '#src/Context/Contexts/SelectableContext';
import {useSelection} from '#src/Context/Contexts/SelectionContext';
import {SelectionProvider} from '#src/Context/Providers/SelectionProvider';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserBlocksQuery} from '#src/Queries/Users/UserBlockQueries';
import {useUserFavoritesQuery} from '#src/Queries/Users/UserFavoriteQueries';
import {useUserMutesQuery} from '#src/Queries/Users/UserMuteQueries';
import {
  USER_RELATION_SCREEN_TITLES,
  USER_RELATION_URL_PATHS,
  type UserRelationMode,
} from '#src/Queries/Users/UserRelationConstants';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {UserHeader} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.usersListScreen>;

/** The user's mutes or blocks (`mode`). Favorites have their own route, `UserFavoritesScreen`. */
export const UsersListScreen = (props: Props) => (
  <UsersListScreenBase navigation={props.navigation} mode={props.route.params?.mode ?? 'favorite'} />
);

/**
 * The user's favorite users. A route of its own, not a mode of `UsersListScreen`, because it is a drawer destination and
 * destinations are told apart by route name.
 */
export const UserFavoritesScreen = (
  props: StackScreenProps<CommonStackParamList, typeof CommonStackComponents.userFavoritesScreen>,
) => <UsersListScreenBase navigation={props.navigation} mode={'favorite'} />;

interface BaseProps {
  navigation: StackNavigationProp<CommonStackParamList>;
  mode: UserRelationMode;
}

/** The shared list behind both user-relation routes, with its checkpoints. */
const UsersListScreenBase = ({navigation, mode}: BaseProps) => {
  const screen = (
    <DisabledFeatureScreen feature={SwiftarrFeature.users} urlPath={USER_RELATION_URL_PATHS[mode]}>
      <SelectionProvider>
        <UsersListScreenInner navigation={navigation} mode={mode} />
      </SelectionProvider>
    </DisabledFeatureScreen>
  );

  if (mode === 'favorite') {
    return <LoggedInScreen>{screen}</LoggedInScreen>;
  }

  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpScreen={CommonStackComponents.userProfileHelpScreen}>{screen}</PreRegistrationScreen>
    </LoggedInScreen>
  );
};

const UsersListScreenInner = ({navigation, mode}: BaseProps) => {
  const {preRegistrationMode} = usePreRegistration();
  const {hasModerator} = usePrivilege();
  const {selectedItems, enableSelection} = useSelection();
  const {fromUserHeader} = useSelectable();
  const favoriteQuery = useUserFavoritesQuery({enabled: mode === 'favorite'});
  const muteQuery = useUserMutesQuery({enabled: mode === 'mute'});
  const blockQuery = useUserBlocksQuery({enabled: mode === 'block'});

  const activeQuery = mode === 'favorite' ? favoriteQuery : mode === 'mute' ? muteQuery : blockQuery;
  const {refreshing, onRefresh, setRefreshing} = useRefresh({
    refresh: activeQuery.refetch,
    isRefreshing: activeQuery.isFetching,
  });

  const getNavButtons = useCallback(() => {
    if (enableSelection) {
      return (
        <UserListSelectionHeaderButtons
          mode={mode}
          items={activeQuery.data ?? []}
          selectedItems={selectedItems}
          setRefreshing={setRefreshing}
        />
      );
    }
    return (
      <View>
        <MaterialHeaderButtons>
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => navigation.push(CommonStackComponents.userDirectoryHelpScreen)}
          />
        </MaterialHeaderButtons>
      </View>
    );
  }, [enableSelection, mode, activeQuery.data, selectedItems, setRefreshing, navigation]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
      title: enableSelection ? `Selected: ${selectedItems.length}` : USER_RELATION_SCREEN_TITLES[mode],
    });
  }, [getNavButtons, mode, navigation, enableSelection, selectedItems.length]);

  const handleUserPress = useCallback(
    (relatedUserHeader: UserHeader) => {
      if (preRegistrationMode && mode === 'favorite') {
        return;
      }
      navigation.push(CommonStackComponents.userProfileScreen, {
        userID: relatedUserHeader.userID,
      });
    },
    [preRegistrationMode, mode, navigation],
  );

  const renderListHeader = useCallback(() => {
    if (enableSelection) {
      return <SelectionButtons items={activeQuery.data?.map(fromUserHeader)} />;
    }
    return <UserListHeader mode={mode} hasModerator={hasModerator} />;
  }, [enableSelection, activeQuery.data, mode, hasModerator, fromUserHeader]);

  if (activeQuery.data === undefined) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <UserFlatList
        userHeaders={activeQuery.data}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        renderListHeader={renderListHeader}
        onUserPress={handleUserPress}
        swipeableMode={mode}
        scrollButtonRaised={!enableSelection}
      />
      {!enableSelection && (
        <UserListFAB
          mode={mode}
          onPress={() =>
            navigation.push(CommonStackComponents.searchUsersScreen, {
              mode: mode,
            })
          }
        />
      )}
    </AppView>
  );
};
