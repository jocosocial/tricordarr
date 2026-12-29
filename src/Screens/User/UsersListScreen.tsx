import type {StackNavigationProp, StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {UserListSelectionHeaderButtons} from '#src/Components/Buttons/HeaderButtons/UserListSelectionHeaderButtons';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {SelectionButtons} from '#src/Components/Buttons/SegmentedButtons/SelectionButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {UserFlatList} from '#src/Components/Lists/User/UserFlatList';
import {UserRelationEmptyView} from '#src/Components/Lists/User/UserRelationEmptyView';
import {UserFavoriteFindView} from '#src/Components/Search/UserSearchBar/UserFavoriteFindView';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSelectable} from '#src/Context/Contexts/SelectableContext';
import {useSelection} from '#src/Context/Contexts/SelectionContext';
import {SelectionProvider} from '#src/Context/Providers/SelectionProvider';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useDeselectOnAction} from '#src/Hooks/List/useDeselectOnAction';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useEmptyListPane} from '#src/Navigation/Split/Panes';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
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
      <PreRegistrationScreen helpPath={AppPaths.userProfileHelp()}>{screen}</PreRegistrationScreen>
    </LoggedInScreen>
  );
};

/** The list, or what to do about it being empty. */
const UsersListScreenInner = ({navigation, mode}: BaseProps) => {
  const openPath = useOpenPath();
  const {preRegistrationMode} = usePreRegistration();
  const {selectedItems, enableSelection} = useSelection();
  const {fromUserHeader} = useSelectable();
  const deselectOnAction = useDeselectOnAction();
  const favoriteQuery = useUserFavoritesQuery({enabled: mode === 'favorite'});
  const muteQuery = useUserMutesQuery({enabled: mode === 'mute'});
  const blockQuery = useUserBlocksQuery({enabled: mode === 'block'});

  const activeQuery = mode === 'favorite' ? favoriteQuery : mode === 'mute' ? muteQuery : blockQuery;
  const {refreshing, onRefresh} = useRefresh({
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
          onActionComplete={deselectOnAction}
        />
      );
    }
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.userDirectoryHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [enableSelection, mode, activeQuery.data, selectedItems, openPath, deselectOnAction]);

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
      openPath(AppPaths.userProfile(relatedUserHeader.userID));
    },
    [preRegistrationMode, mode, openPath],
  );

  const renderListHeader = useCallback(() => {
    if (enableSelection) {
      return <SelectionButtons items={activeQuery.data?.map(fromUserHeader)} />;
    }
    return null;
  }, [enableSelection, activeQuery.data, fromUserHeader]);

  const isEmpty = activeQuery.data?.length === 0;
  useEmptyListPane(isEmpty);

  if (activeQuery.data === undefined) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  const refreshControl = <AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />;

  // The search stays outside the list, so it keeps the keyboard when the first favorite replaces the empty view.
  return (
    <AppView>
      {preRegistrationMode && mode === 'favorite' && <UserFavoriteFindView favorites={activeQuery.data} />}
      {isEmpty ? (
        <ScrollingContentView isStack={true} refreshControl={refreshControl}>
          <UserRelationEmptyView mode={mode} />
        </ScrollingContentView>
      ) : (
        <UserFlatList
          userHeaders={activeQuery.data}
          refreshControl={refreshControl}
          renderListHeader={renderListHeader}
          onUserPress={handleUserPress}
          swipeableMode={mode}
        />
      )}
    </AppView>
  );
};
