import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {UserFindSearchBar} from '#src/Components/Search/UserSearchBar/UserFindSearchBar';
import {UserMatchSearchBar} from '#src/Components/Search/UserSearchBar/UserMatchSearchBar';
import {UserBlockText, UserFavoriteText, UserMuteText} from '#src/Components/Text/UserRelationsText';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserBlockMutation} from '#src/Queries/Users/UserBlockMutations';
import {useUserBlocksQuery} from '#src/Queries/Users/UserBlockQueries';
import {useUserFavoriteMutation} from '#src/Queries/Users/UserFavoriteMutations';
import {useUserFavoritesQuery} from '#src/Queries/Users/UserFavoriteQueries';
import {useUserMuteMutation} from '#src/Queries/Users/UserMuteMutations';
import {useUserMutesQuery} from '#src/Queries/Users/UserMuteQueries';
import {
  USER_RELATION_ACTIONS,
  USER_RELATION_SEARCH_SCREEN_TITLES,
  USER_RELATION_URL_PATHS,
} from '#src/Queries/Users/UserRelationConstants';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {UserHeader} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.searchUsersScreen>;

export const SearchUsersScreen = (props: Props) => {
  const {mode} = props.route.params;
  const screen = (
    <DisabledFeatureScreen feature={SwiftarrFeature.users} urlPath={USER_RELATION_URL_PATHS[mode]}>
      <SearchUsersScreenInner {...props} />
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

const SearchUsersScreenInner = ({navigation, route}: Props) => {
  const openPath = useOpenPath();
  const {preRegistrationMode} = usePreRegistration();
  const {setSnackbarPayload} = useSnackbar();
  const mode = route.params.mode;
  const favoriteMutation = useUserFavoriteMutation();
  const muteMutation = useUserMuteMutation();
  const blockMutation = useUserBlockMutation();
  const favoriteQuery = useUserFavoritesQuery({enabled: mode === 'favorite'});
  const muteQuery = useUserMutesQuery({enabled: mode === 'mute'});
  const blockQuery = useUserBlocksQuery({enabled: mode === 'block'});

  const activeQuery = mode === 'favorite' ? favoriteQuery : mode === 'mute' ? muteQuery : blockQuery;

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item title={'Help'} iconName={AppIcons.help} onPress={() => openPath(AppPaths.userDirectoryHelp())} />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
      title: USER_RELATION_SEARCH_SCREEN_TITLES[mode],
    });
  }, [getNavButtons, mode, navigation]);

  const isPending = favoriteMutation.isPending || muteMutation.isPending || blockMutation.isPending;

  /** Add the picked user to the list for this screen's mode. Ignored, and the search disabled, while a request is in flight. */
  const handleAddRelation = (userHeader: UserHeader) => {
    if (isPending) {
      return;
    }
    const successMessages: Record<typeof mode, string> = {
      favorite: `Added ${userHeader.username} to favorites`,
      mute: `Muted ${userHeader.username}`,
      block: `Blocked ${userHeader.username}`,
    };

    if (mode === 'favorite') {
      favoriteMutation.mutate(
        {
          action: USER_RELATION_ACTIONS[mode].add as 'favorite',
          header: userHeader,
        },
        {
          onSuccess: () => {
            setSnackbarPayload({message: successMessages.favorite, messageType: 'success'});
          },
        },
      );
      return;
    }

    if (mode === 'mute') {
      muteMutation.mutate(
        {
          action: USER_RELATION_ACTIONS[mode].add as 'mute',
          header: userHeader,
        },
        {
          onSuccess: () => {
            setSnackbarPayload({message: successMessages.mute, messageType: 'success'});
          },
        },
      );
      return;
    }

    blockMutation.mutate(
      {
        action: USER_RELATION_ACTIONS[mode].add as 'block',
        header: userHeader,
      },
      {
        onSuccess: () => {
          setSnackbarPayload({message: successMessages.block, messageType: 'success'});
        },
      },
    );
  };

  if (activeQuery.data === undefined) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <PaddedContentView padTop={true}>
          {mode === 'favorite' && <UserFavoriteText />}
          {mode === 'mute' && <UserMuteText />}
          {mode === 'block' && <UserBlockText />}
        </PaddedContentView>
        <PaddedContentView>
          {mode === 'favorite' && preRegistrationMode ? (
            <UserFindSearchBar
              testID={'userSearchFind-input'}
              excludeHeaders={activeQuery.data}
              onPress={handleAddRelation}
              clearOnPress={true}
              disabled={isPending}
            />
          ) : (
            <UserMatchSearchBar
              testID={'userSearchMatch-input'}
              excludeHeaders={activeQuery.data}
              onPress={handleAddRelation}
              clearOnPress={true}
              disabled={isPending}
            />
          )}
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
