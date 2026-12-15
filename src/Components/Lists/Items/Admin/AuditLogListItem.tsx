import React, {useCallback, useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {UserBylineTag} from '#src/Components/Text/Tags/UserBylineTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {AuditLogEntryData} from '#src/Structs/AdminControllerStructs';

interface AuditLogListItemProps {
  entry: AuditLogEntryData;
}

/**
 * One audit log entry: what happened, who did it (or "Server"), who it was about, and its details.
 */
export const AuditLogListItem = ({entry}: AuditLogListItemProps) => {
  const navigation = useCommonStack();
  const {theme} = useAppTheme();
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          ...commonStyles.paddingHorizontalSmall,
          ...commonStyles.paddingVerticalSmall,
          ...commonStyles.flexColumn,
          backgroundColor: theme.colors.background,
        },
        headerRow: {
          ...commonStyles.flexRow,
          alignItems: 'flex-start',
        },
        title: {
          ...commonStyles.flex,
          ...commonStyles.bold,
        },
        time: {
          ...commonStyles.marginLeftSmall,
        },
        label: {
          ...commonStyles.fontSizeLabel,
          ...commonStyles.onBackground,
          ...commonStyles.marginTopSmall,
        },
        text: {
          ...commonStyles.fontSizeDefault,
        },
      }),
    [commonStyles, theme.colors.background],
  );

  const details = useMemo(() => Object.entries(entry.details).sort(([a], [b]) => a.localeCompare(b)), [entry.details]);

  const onPressActor = useCallback(() => {
    if (entry.actor) {
      navigation.push(CommonStackComponents.userProfileScreen, {userID: entry.actor.userID});
    }
  }, [entry.actor, navigation]);

  const onPressTarget = useCallback(() => {
    if (entry.targetUser) {
      navigation.push(CommonStackComponents.userProfileScreen, {userID: entry.targetUser.userID});
    }
  }, [entry.targetUser, navigation]);

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <Text style={styles.title} selectable={false}>
          {entry.eventLabel}
        </Text>
        <RelativeTimeTag date={new Date(entry.timestamp)} style={styles.time} />
      </View>
      <Text style={styles.label} selectable={false}>
        By:
      </Text>
      {entry.actor ? (
        <UserBylineTag user={entry.actor} onPress={onPressActor} style={styles.text} />
      ) : (
        <Text style={styles.text}>Server</Text>
      )}
      {entry.targetUser && (
        <>
          <Text style={styles.label} selectable={false}>
            Target:
          </Text>
          <UserBylineTag user={entry.targetUser} onPress={onPressTarget} style={styles.text} />
        </>
      )}
      <Text style={styles.label} selectable={false}>
        Subject:
      </Text>
      <Text style={styles.text}>{entry.subject}</Text>
      {details.length > 0 && (
        <>
          <Text style={styles.label} selectable={false}>
            Details:
          </Text>
          {details.map(([key, value]) => (
            <Text key={key} style={styles.text}>{`${key}: ${value}`}</Text>
          ))}
        </>
      )}
    </View>
  );
};
