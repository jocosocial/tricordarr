import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect} from 'react';
import {Text} from 'react-native-paper';

import {useModerationHeaderButtons} from '#src/Components/Buttons/HeaderButtons/ModerationHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {GroupContentRow, RowGroup} from '#src/Components/Lists/RowGroup';
import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ModerationContentLayoutView} from '#src/Components/Views/Moderation/Content/ModerationContentLayoutView';
import {ModerationActionRow} from '#src/Components/Views/Moderation/ModerationActionRow';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertApproveMicroKaraokeSong, alertDeleteMicroKaraokeSnippet} from '#src/Libraries/Alerts/ModerationAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getModerateResourcePath} from '#src/Libraries/ModerationNavigation';
import {ShareContentType} from '#src/Libraries/Sharing';
import {
  type CommonStackComponents,
  type CommonStackParamList,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {getMicroKaraokeModerationCacheKeys} from '#src/Queries/Moderation/ModerationCacheKeys';
import {
  useMicroKaraokeApproveSongMutation,
  useMicroKaraokeSnippetDeleteMutation,
} from '#src/Queries/Moderation/ModerationMutations';
import {
  useMicroKaraokeModerationSnippetsQuery,
  useMicroKaraokeModerationSongQuery,
} from '#src/Queries/Moderation/ModerationQueries';
import {ModeratorFeatureScreen} from '#src/Screens/Checkpoint/ModeratorFeatureScreen';

type Props = NativeStackScreenProps<CommonStackParamList, typeof CommonStackComponents.moderateMicroKaraokeSongScreen>;

const ModerateMicroKaraokeSongScreenInner = ({route}: Props) => {
  const openUrl = useOpenExternalUrl('Unable to open the video.');
  const songID = Number.parseInt(route.params.id, 10);
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {setSnackbarPayload} = useSnackbar();
  const songQuery = useMicroKaraokeModerationSongQuery(songID);
  const snippetsQuery = useMicroKaraokeModerationSnippetsQuery(songID);
  const {refreshing, onRefresh} = useRefresh({
    refresh: async () => {
      await Promise.all([songQuery.refetch(), snippetsQuery.refetch()]);
    },
  });
  const deleteMutation = useMicroKaraokeSnippetDeleteMutation();
  const approveMutation = useMicroKaraokeApproveSongMutation();
  const getNavButtons = useModerationHeaderButtons({
    moderateType: ShareContentType.microKaraokeSongModerate,
    moderateID: songID,
  });

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const song = songQuery.data;
  const snippets = snippetsQuery.data;

  if (songQuery.isLoading || snippetsQuery.isLoading || !song || !snippets) {
    return (
      <AppView>
        <LoadingView refreshing={refreshing} onRefresh={onRefresh} />
      </AppView>
    );
  }

  // The mutation hooks refetch these, since the song list, snippets and action log are server-generated.
  const moderationKeys = getMicroKaraokeModerationCacheKeys(songID);

  const onApprove = () => {
    alertApproveMicroKaraokeSong(() => {
      approveMutation.mutate(
        {songID, moderationKeys},
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Song approved.', messageType: 'info'});
          },
        },
      );
    });
  };

  const onDeleteSnippet = (snippetID: string) => {
    alertDeleteMicroKaraokeSnippet(() => {
      deleteMutation.mutate(
        {snippetID, moderationKeys},
        {
          onSuccess: () => {
            setSnackbarPayload({message: 'Clip deleted.', messageType: 'info'});
          },
        },
      );
    });
  };

  const canApprove = Boolean(song.completionTime) && !song.modApproved;

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <ModerationContentLayoutView
          content={
            <RowGroup title={'Content'}>
              <GroupContentRow>
                <Text variant={'titleMedium'}>
                  {song.songName} — {song.artistName}
                </Text>
                <Text>
                  {song.modApproved
                    ? 'Approved'
                    : song.completionTime
                      ? 'Complete, awaiting approval'
                      : `In progress (${song.totalSnippetSlots} slots)`}
                </Text>
              </GroupContentRow>
              <GroupContentRow>
                <PrimaryActionButton
                  testID={'microKaraokeSongModerateApprove-button'}
                  buttonText={'Approve'}
                  disabled={!canApprove || approveMutation.isPending}
                  isLoading={approveMutation.isPending}
                  onPress={onApprove}
                />
              </GroupContentRow>
            </RowGroup>
          }
          actions={
            <RowGroup title={'Clips'}>
              {snippets.length === 0 ? (
                <GroupContentRow>
                  <Text>No clips for this song.</Text>
                </GroupContentRow>
              ) : (
                snippets.map(snippet => (
                  <GroupContentRow key={snippet.snippetID}>
                    <Text>Clip {snippet.snippetIndex + 1}</Text>
                    <UserBylineTag
                      user={snippet.user}
                      onPress={() => openPath(AppPaths.userProfile(snippet.user.userID))}
                    />
                    <ModerationActionRow
                      buttons={[
                        {
                          label: 'Watch',
                          disabled: !snippet.videoURL,
                          onPress: () => {
                            if (snippet.videoURL) {
                              openUrl(snippet.videoURL);
                            }
                          },
                        },
                        {
                          label: 'Delete Clip',
                          disabled: !snippet.videoURL || deleteMutation.isPending,
                          onPress: () => onDeleteSnippet(snippet.snippetID),
                        },
                        {
                          label: 'Mod User',
                          onPress: () => openPath(getModerateResourcePath('user', snippet.user.userID)),
                        },
                      ]}
                    />
                  </GroupContentRow>
                ))
              )}
            </RowGroup>
          }
        />
      </ScrollingContentView>
    </AppView>
  );
};

export const ModerateMicroKaraokeSongScreen = (props: Props) => {
  return (
    <ModeratorFeatureScreen>
      <ModerateMicroKaraokeSongScreenInner {...props} />
    </ModeratorFeatureScreen>
  );
};
