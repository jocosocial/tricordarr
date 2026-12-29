import React, {memo, useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {ListItem} from '#src/Components/Lists/ListItem';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useIsOpenDetail} from '#src/Navigation/Split/useIsOpenDetail';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {EventFeedbackReport} from '#src/Structs/ControllerStructs';

interface EventFeedbackReportListItemProps {
  report: EventFeedbackReport & {id: string};
}

/** The screen that highlights the row while it is open beside the list. */
const REPORT_SCREENS = [CommonStackComponents.adminEventFeedbackReportScreen];

/**
 * FlashList row for a feedback report: large event title, smaller host name and filed date.
 * Shows the actionable icon on the right when the report is marked. Highlighted while its report is open beside the list.
 */
const EventFeedbackReportListItemInternal = ({report}: EventFeedbackReportListItemProps) => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const isOpen = useIsOpenDetail(REPORT_SCREENS, 'feedbackID', report.id);
  const isActionable = report.adminFields?.actionable ?? false;

  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          backgroundColor: isOpen ? theme.colors.secondaryContainer : theme.colors.background,
          ...commonStyles.paddingRightSmall,
        },
        title: {
          ...commonStyles.onBackground,
        },
        description: {
          ...commonStyles.onBackground,
        },
        rightContainer: {
          ...commonStyles.marginLeftSmall,
          ...commonStyles.justifyCenter,
        },
      }),
    [commonStyles, isOpen, theme.colors.background, theme.colors.secondaryContainer],
  );

  const onPress = useCallback(() => {
    openPath(AppPaths.adminEventFeedbackReport(report.id));
  }, [openPath, report.id]);

  const getDescription = useCallback(() => {
    const filedDate = report.reportModDate ? new Date(report.reportModDate) : undefined;
    return (
      <View>
        <Text variant={'bodyMedium'} style={styles.description} selectable={false}>
          By {report.hostName}
        </Text>
        <Text variant={'bodyMedium'} style={styles.description} selectable={false}>
          Filed {filedDate ? <RelativeTimeTag date={filedDate} variant={'bodyMedium'} /> : 'unknown'}
        </Text>
      </View>
    );
  }, [report.hostName, report.reportModDate, styles.description]);

  const getRight = useCallback(() => {
    if (!isActionable) {
      return undefined;
    }
    return (
      <View style={styles.rightContainer}>
        <AppIcon icon={AppIcons.actionable} />
      </View>
    );
  }, [isActionable, styles.rightContainer]);

  return (
    <ListItem
      style={styles.item}
      title={report.eventTitle}
      titleStyle={styles.title}
      titleNumberOfLines={0}
      description={getDescription}
      descriptionStyle={styles.description}
      descriptionNumberOfLines={2}
      onPress={onPress}
      right={getRight}
    />
  );
};

export const EventFeedbackReportListItem = memo(EventFeedbackReportListItemInternal);
