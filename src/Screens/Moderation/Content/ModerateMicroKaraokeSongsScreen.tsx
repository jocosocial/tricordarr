import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useEffect, useMemo} from 'react';
import {StyleSheet} from 'react-native';
import {Text} from 'react-native-paper';

import {useModerationHeaderButtons} from '#src/Components/Buttons/HeaderButtons/ModerationHeaderButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {NavigationListItem} from '#src/Components/Lists/Items/NavigationListItem';
import {RowGroup} from '#src/Components/Lists/RowGroup';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useEmptyListPane} from '#src/Navigation/Split/Panes';
import {
  type CommonStackComponents,
  type CommonStackParamList,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useMicroKaraokeModerationSongListQuery} from '#src/Queries/Moderation/ModerationQueries';
import {ModeratorFeatureScreen} from '#src/Screens/Checkpoint/ModeratorFeatureScreen';

type Props = NativeStackScreenProps<CommonStackParamList, typeof CommonStackComponents.moderateMicroKaraokeSongsScreen>;

/**
 * The Micro Karaoke songs for moderators to review. A song opens its moderate screen, beside the list in a split view.
 */
const ModerateMicroKaraokeSongsScreenInner = () => {
  const {commonStyles} = useStyles();
  const navigation = useCommonStack();
  const {data, refetch, isLoading} = useMicroKaraokeModerationSongListQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const getNavButtons = useModerationHeaderButtons();
  useEmptyListPane(data?.length === 0);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        empty: {
          ...commonStyles.marginTopSmall,
        },
      }),
    [commonStyles],
  );

  if (isLoading || !data) {
    return (
      <AppView>
        <LoadingView refreshing={refreshing} onRefresh={onRefresh} />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        overScroll={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        {data.length === 0 ? (
          <PaddedContentView>
            <Text style={styles.empty}>No Micro Karaoke songs to review.</Text>
          </PaddedContentView>
        ) : (
          <RowGroup>
            {data.map(song => {
              let status = 'In progress';
              if (song.modApproved) {
                status = 'Approved';
              } else if (song.completionTime) {
                status = 'Complete, needs approval';
              }
              return (
                <NavigationListItem
                  key={String(song.songID)}
                  title={`${song.songName} — ${song.artistName}`}
                  description={status}
                  navPath={AppPaths.moderateMicroKaraokeSong(String(song.songID))}
                />
              );
            })}
          </RowGroup>
        )}
      </ScrollingContentView>
    </AppView>
  );
};

export const ModerateMicroKaraokeSongsScreen = (_props: Props) => {
  return (
    <ModeratorFeatureScreen>
      <ModerateMicroKaraokeSongsScreenInner />
    </ModeratorFeatureScreen>
  );
};
