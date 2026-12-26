import React, {useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text, TouchableRipple} from 'react-native-paper';

import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {ReportType} from '#src/Enums/ReportType';
import {ModeratorActionTypeHelpers} from '#src/Helpers/Enums/ModeratorActionTypeHelpers';
import {ReportTypeHelpers} from '#src/Helpers/Enums/ReportTypeHelpers';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getModerateScreenPath} from '#src/Libraries/ModerationNavigation';
import {useIsOpenPath} from '#src/Navigation/Split/useIsOpenPath';
import type {ModeratorActionLogData} from '#src/Structs/ControllerStructs';

interface ModerationLogListItemProps {
  action: ModeratorActionLogData;
}

/**
 * The path of the moderate screen a logged action opens: the account for an action on the account, otherwise the
 * content it was taken on.
 */
const getActionPath = (action: ModeratorActionLogData): string =>
  action.contentType === ReportType.userProfile && ModeratorActionTypeHelpers.isAccountAction(action.actionType)
    ? AppPaths.moderateUser(action.contentID)
    : getModerateScreenPath(action.contentType, action.contentID);

/**
 * One logged moderator action: who acted, what they did, and who it targeted. In the list pane of a split view it is
 * highlighted while the screen it opens is beside it, as is every other action on the same thing.
 */
export const ModerationLogListItem = ({action}: ModerationLogListItemProps) => {
  const openPath = useOpenPath();
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const path = getActionPath(action);
  const isOpen = useIsOpenPath(path);
  const styles = useMemo(
    () =>
      StyleSheet.create({
        ripple: {
          ...(isOpen ? {backgroundColor: theme.colors.secondaryContainer} : undefined),
        },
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
    [commonStyles, isOpen, theme.colors.secondaryContainer],
  );

  const onPressModerator = useCallback(() => {
    openPath(AppPaths.userProfile(action.moderator.userID));
  }, [action.moderator.userID, openPath]);

  const onPressTarget = useCallback(() => {
    openPath(AppPaths.userProfile(action.targetUser.userID));
  }, [action.targetUser.userID, openPath]);

  const onPress = useCallback(() => openPath(path), [openPath, path]);

  return (
    <TouchableRipple onPress={onPress} style={styles.ripple} accessibilityState={{selected: isOpen}}>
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
