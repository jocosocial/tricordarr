import React, {type PropsWithChildren, useMemo} from 'react';
import {StyleSheet} from 'react-native';
import type {SwipeableMethods} from 'react-native-gesture-handler/ReanimatedSwipeable';
import type {SharedValue} from 'react-native-reanimated';

import {SwipeableButton} from '#src/Components/Buttons/SwipeableButton';
import {BaseSwipeable} from '#src/Components/Swipeables/BaseSwipeable';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useCommunitySupportDiscussion} from '#src/Hooks/CommunitySupport/useCommunitySupportDiscussion';
import type {CommunitySupportReportListData} from '#src/Structs/ControllerStructs';

interface CommunitySupportReportListItemSwipeableProps extends PropsWithChildren {
  report: CommunitySupportReportListData;
  enabled?: boolean;
}

/**
 * Swipe action for a Community Support report row: a blue Discussion button that opens the report's
 * private discussion thread. Only reports that already have a thread can be swiped.
 */
export const CommunitySupportReportListItemSwipeable = ({
  report,
  enabled = true,
  children,
}: CommunitySupportReportListItemSwipeableProps) => {
  const {theme} = useAppTheme();
  const {openDiscussion, isPending} = useCommunitySupportDiscussion();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        discussion: {backgroundColor: theme.colors.twitarrNeutralButton},
        discussionText: {color: theme.colors.onTwitarrNeutralButton},
      }),
    [theme.colors],
  );

  const renderRightPanel = (
    _progress: SharedValue<number>,
    _translation: SharedValue<number>,
    swipeable: SwipeableMethods,
  ) => (
    <SwipeableButton
      testID={'communitySupportReportDiscussion-button'}
      text={'Discussion'}
      iconName={AppIcons.forum}
      refreshing={isPending}
      disabled={isPending}
      onPress={() =>
        openDiscussion({reportID: report.id, hasDiscussion: report.hasDiscussion, onSettled: () => swipeable.close()})
      }
      style={styles.discussion}
      textStyle={styles.discussionText}
      iconColor={theme.colors.onTwitarrNeutralButton}
    />
  );

  return (
    <BaseSwipeable enabled={enabled && report.hasDiscussion} renderRightPanel={renderRightPanel}>
      {children}
    </BaseSwipeable>
  );
};
