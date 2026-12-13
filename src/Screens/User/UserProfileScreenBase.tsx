import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';

import {UserProfileFABGroup} from '#src/Components/Buttons/FloatingActionButtons/UserProfileFABGroup';
import {UserProfileSelfFAB} from '#src/Components/Buttons/FloatingActionButtons/UserProfileSelfFAB';
import {HeaderProfileFavoriteButton} from '#src/Components/Buttons/HeaderButtons/HeaderProfileFavoriteButton';
import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {UserContentCard} from '#src/Components/Cards/UserProfile/UserContentCard';
import {UserNoteCard} from '#src/Components/Cards/UserProfile/UserNoteCard';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {UserProfileScreenActionsMenu} from '#src/Components/Menus/User/UserProfileScreenActionsMenu';
import {UserProfileSelfActionsMenu} from '#src/Components/Menus/User/UserProfileSelfActionsMenu';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {UserProfileView} from '#src/Components/Views/UserProfileView';
import {BlockedOrMutedWarningView} from '#src/Components/Views/Warnings/BlockedOrMutedWarningView';
import {useOobe} from '#src/Context/Contexts/OobeContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserBlocksQuery} from '#src/Queries/Users/UserBlockQueries';
import {useUserFavoritesQuery} from '#src/Queries/Users/UserFavoriteQueries';
import {useUserMutesQuery} from '#src/Queries/Users/UserMuteQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import type {ProfilePublicData} from '#src/Structs/ControllerStructs';

interface Props {
  data?: ProfilePublicData;
  refetch: () => Promise<any>;
  isLoading: boolean;
}

export const UserProfileScreenBase = (props: Props) => {
  return (
    <LoggedInScreen>
      <UserProfileScreenBaseInner {...props} />
    </LoggedInScreen>
  );
};

/**
 * Screen for the user's own profile.
 *
 * If the user hasn't completed the OOBE, they will not see the content card.
 */
const UserProfileScreenBaseInner = ({data, refetch, isLoading}: Props) => {
  const {currentUserID} = useSession();
  const [isMuted, setIsMuted] = useState(false);
  const [isBlocked, setIsBlocked] = useState(false);
  const commonNavigation = useCommonStack();
  const {setString} = useClipboard();
  const {preRegistrationMode} = usePreRegistration();
  // Swiftarr doesn't allow these lists during pre-registration.
  const {refetch: refetchFavorites} = useUserFavoritesQuery({enabled: !preRegistrationMode});
  const {data: mutes, refetch: refetchMutes} = useUserMutesQuery({enabled: !preRegistrationMode});
  const {data: blocks, refetch: refetchBlocks} = useUserBlocksQuery({enabled: !preRegistrationMode});
  const {oobeCompleted} = useOobe();
  const isSelf = data?.header.userID === currentUserID;
  const {refreshing, setRefreshing, onRefresh} = useRefresh({
    refresh: useCallback(async () => {
      const refreshes = [
        refetch(),
        ...(preRegistrationMode ? [] : [refetchFavorites(), refetchMutes(), refetchBlocks()]),
      ];
      await Promise.all(refreshes);
    }, [refetch, refetchFavorites, refetchMutes, refetchBlocks, preRegistrationMode]),
  });

  const getNavButtons = useCallback(() => {
    if (data && isSelf) {
      return (
        <View>
          <MaterialHeaderButtons left>
            <UserProfileSelfActionsMenu header={data.header} />
          </MaterialHeaderButtons>
        </View>
      );
    }
    return (
      <View>
        <MaterialHeaderButtons>
          {data && (
            <>
              <HeaderProfileFavoriteButton profile={data} />
              <UserProfileScreenActionsMenu profile={data} isMuted={isMuted} isBlocked={isBlocked} />
            </>
          )}
        </MaterialHeaderButtons>
      </View>
    );
  }, [data, isSelf, isMuted, isBlocked]);

  useEffect(() => {
    commonNavigation.setOptions({
      headerRight: getNavButtons,
    });
    // Reset the mute/block state before re-determining.
    setIsMuted(false);
    setIsBlocked(false);
    if (data) {
      // Determine if the user should be blocked, muted, etc.
      mutes?.map(mutedUserHeader => {
        if (mutedUserHeader.userID === data.header.userID) {
          setIsMuted(true);
        }
      });
      blocks?.map(blockedUserHeader => {
        if (blockedUserHeader.userID === data.header.userID) {
          setIsBlocked(true);
        }
      });
    }
  }, [blocks, getNavButtons, mutes, commonNavigation, data]);

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  if (!data) {
    return <ErrorView refreshing={refreshing} onRefresh={onRefresh} />;
  }

  return (
    <AppView contentWidth={'wide'}>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <BlockedOrMutedWarningView muted={isMuted} blocked={isBlocked} />
        <UserProfileView user={data} setRefreshing={setRefreshing} />
        {data.note && (
          <PaddedContentView>
            <UserNoteCard
              user={data}
              // Notes can't be edited in pre-registration mode. Long press to copy still works.
              onPress={
                preRegistrationMode
                  ? undefined
                  : () =>
                      commonNavigation.push(CommonStackComponents.userPrivateNoteScreen, {userID: data.header.userID})
              }
              onLongPress={() => {
                if (data.note !== undefined) {
                  setString(data.note);
                }
              }}
            />
          </PaddedContentView>
        )}
        {oobeCompleted && (
          <PaddedContentView>
            <UserContentCard user={data} />
          </PaddedContentView>
        )}
      </ScrollingContentView>
      {isSelf ? <UserProfileSelfFAB /> : <UserProfileFABGroup profile={data} />}
    </AppView>
  );
};
