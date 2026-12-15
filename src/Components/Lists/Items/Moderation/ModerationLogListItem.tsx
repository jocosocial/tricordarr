import React, {useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text, TouchableRipple} from 'react-native-paper';

import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {ReportType} from '#src/Enums/ReportType';
import {ModeratorActionTypeHelpers} from '#src/Helpers/Enums/ModeratorActionTypeHelpers';
import {ReportTypeHelpers} from '#src/Helpers/Enums/ReportTypeHelpers';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {pushModerateScreen} from '#src/Libraries/ModerationNavigation';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {ModeratorActionLogData} from '#src/Structs/ControllerStructs';

interface ModerationLogListItemProps {
  action: ModeratorActionLogData;
}

/**
 * One logged moderator action: who acted, what they did, and who it targeted.
 */
export const ModerationLogListItem = ({action}: ModerationLogListItemProps) => {
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          ...commonStyles.paddingHorizontalSmall,
          ...commonStyles.paddingVerticalSmall,
          ...commonStyles.flexColumn,
        },
        headerRow: {
          ...commonStyles.flexRow,
          alignItems: 'flex-start',
        },
        bylineContainer: {
          ...commonStyles.flex,
        },
        label: {
          ...commonStyles.fontSizeLabel,
          ...commonStyles.onBackground,
        },
        sectionLabel: {
          ...commonStyles.fontSizeLabel,
          ...commonStyles.onBackground,
          ...commonStyles.marginTopSmall,
        },
        byline: {
          ...commonStyles.fontSizeDefault,
        },
        time: {
          ...commonStyles.marginLeftSmall,
        },
        action: {
          ...commonStyles.fontSizeDefault,
          ...commonStyles.onBackground,
        },
      }),
    [commonStyles],
  );

  const onPressModerator = useCallback(() => {
    openPath(AppPaths.userProfile(action.moderator.userID));
  }, [action.moderator.userID, openPath]);

  const onPressTarget = useCallback(() => {
    openPath(AppPaths.userProfile(action.targetUser.userID));
  }, [action.targetUser.userID, openPath]);

  const onPress = useCallback(() => {
    if (
      action.contentType === ReportType.userProfile &&
      ModeratorActionTypeHelpers.isAccountAction(action.actionType)
    ) {
      openPath(AppPaths.moderateUser(action.contentID));
      return;
    }
    pushModerateScreen(navigation, action.contentType, action.contentID);
  }, [action.actionType, action.contentID, action.contentType, navigation, openPath]);

  return (
    <TouchableRipple onPress={onPress}>
      <View style={styles.container}>
        <Text style={styles.label} selectable={false}>
          Moderator:
        </Text>
        <View style={styles.headerRow}>
          <View style={styles.bylineContainer}>
            <UserBylineTag user={action.moderator} onPress={onPressModerator} style={styles.byline} />
          </View>
          <RelativeTimeTag date={new Date(action.timestamp)} style={styles.time} />
        </View>
        <Text style={styles.sectionLabel} selectable={false}>
          Action:
        </Text>
        <Text style={styles.action} selectable={false}>
          {`${ModeratorActionTypeHelpers.getLabel(action.actionType)} ${ReportTypeHelpers.getLabel(action.contentType)}`}
        </Text>
        <Text style={styles.sectionLabel} selectable={false}>
          Target:
        </Text>
        <UserBylineTag user={action.targetUser} onPress={onPressTarget} style={styles.byline} />
      </View>
    </TouchableRipple>
  );
};
