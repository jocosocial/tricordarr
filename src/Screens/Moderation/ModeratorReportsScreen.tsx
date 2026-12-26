import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import React, {useCallback, useEffect, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {useModerationHeaderButtons} from '#src/Components/Buttons/HeaderButtons/ModerationHeaderButtons';
import {ModerationReportsButtons} from '#src/Components/Buttons/SegmentedButtons/ModerationReportsButtons';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {ModerationReportsList} from '#src/Components/Lists/Moderation/ModerationReportsList';
import {AppView} from '#src/Components/Views/AppView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useModeration} from '#src/Context/Contexts/ModerationContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {isClosedReportsParam} from '#src/Libraries/Moderation/ModerationStateContext';
import {useEmptyListPane} from '#src/Navigation/Split/Panes';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useModerationReportsQuery} from '#src/Queries/Moderation/ModerationQueries';
import {ModeratorFeatureScreen} from '#src/Screens/Checkpoint/ModeratorFeatureScreen';

type Props = NativeStackScreenProps<CommonStackParamList, typeof CommonStackComponents.moderatorReportsScreen>;

/**
 * The reports against content, open or closed, chosen with the buttons at the top. The choice is the route's `closed`
 * param, so a link to closed reports opens on Closed, and the choice survives the screen being drawn again in a pane.
 */
const ModeratorReportsScreenInner = ({route, navigation}: Props) => {
  const {commonStyles} = useStyles();
  const {data, refetch, isLoading} = useModerationReportsQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const getNavButtons = useModerationHeaderButtons();
  const showClosed = isClosedReportsParam(route.params?.closed);
  const {groupsFromReports, filterByClosed} = useModeration();

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        buttons: {
          ...commonStyles.paddingTopSmall,
          ...commonStyles.paddingBottomSmall,
          ...commonStyles.paddingHorizontalSmall,
        },
      }),
    [commonStyles],
  );

  const setShowClosed = useCallback((closed: boolean) => navigation.setParams({closed}), [navigation]);

  const groups = useMemo(() => {
    if (!data) {
      return [];
    }
    return filterByClosed(groupsFromReports(data), showClosed);
  }, [data, showClosed, filterByClosed, groupsFromReports]);

  useEmptyListPane(!!data && groups.length === 0);

  // The buttons stay above the list, also while it loads, so the other list is always one tap away.
  return (
    <AppView>
      <View style={styles.buttons}>
        <ModerationReportsButtons showClosed={showClosed} setShowClosed={setShowClosed} />
      </View>
      {isLoading || !data ? (
        <LoadingView refreshing={refreshing} onRefresh={onRefresh} />
      ) : (
        <ModerationReportsList
          key={showClosed ? 'closed' : 'open'}
          groups={groups}
          showUnread={!showClosed}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        />
      )}
    </AppView>
  );
};

export const ModeratorReportsScreen = (props: Props) => {
  return (
    <ModeratorFeatureScreen>
      <ModeratorReportsScreenInner {...props} />
    </ModeratorFeatureScreen>
  );
};
