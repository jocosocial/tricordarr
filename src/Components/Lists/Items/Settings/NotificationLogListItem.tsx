import React, {useMemo} from 'react';
import {StyleSheet} from 'react-native';
import {List} from 'react-native-paper';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useDownloadSheet} from '#src/Context/Contexts/DownloadSheetContext';
import {useLinking} from '#src/Context/Contexts/LinkingContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {accountName} from '#src/Libraries/Account';
import type {NotificationLogItem} from '#src/Libraries/NotificationLog/merging';
import {appUrl} from '#src/Libraries/UrlParser';
import {NotificationTypeData} from '#src/Structs/SocketStructs';

interface NotificationLogListItemProps {
  item: NotificationLogItem;
}

/** Title suffix for the statuses that deserve a flag; other statuses add nothing. */
const STATUS_LABELS: Partial<Record<NotificationLogItem['status'], string>> = {
  missed: 'Missed by this device',
  notOnServer: 'Not on server',
};

/**
 * A single row in the NotificationLogScreen list. Modeled on LogEntryListItem: always shows
 * the full title/description text (no truncation), and long-press shares the raw socket
 * payload (or the server's entry, for an event this device never received) via the download
 * sheet. An event that another account received is labelled with that account and does not open,
 * since its content belongs to that account's session. A row the device missed, or that the
 * server has no record of, carries an icon and label saying so.
 */
export const NotificationLogListItem = ({item}: NotificationLogListItemProps) => {
  const entry = item.local;
  const {theme} = useAppTheme();
  const {commonStyles} = useStyles();
  const {openDownloadSheet} = useDownloadSheet();
  const {setSnackbarPayload} = useSnackbar();
  const {openAppUrl} = useLinking();
  const {accounts, currentAccount} = useSession();
  // Entries without an account (logged by an older build) are taken to be the active account's.
  const isOtherAccount = entry?.accountID !== undefined && entry.accountID !== currentAccount?.accountID;
  const otherAccount = isOtherAccount ? accounts.find(account => account.accountID === entry?.accountID) : undefined;
  const otherAccountName = otherAccount ? accountName(otherAccount) : 'another account';

  const handlePress = () => {
    if (isOtherAccount) {
      setSnackbarPayload({
        message: `This event was for ${otherAccountName}. Switch accounts to open it.`,
        messageType: 'info',
      });
      return;
    }
    // Same route the event's push notification opens. openAppUrl pushes it onto the current stack
    // when it can, so back returns to the log.
    const url = NotificationTypeData.getUrl(item.type, item.contentID);
    if (!url) {
      setSnackbarPayload({message: 'Nothing to open for this event.', messageType: 'info'});
      return;
    }
    openAppUrl(appUrl(url));
  };

  const handleLongPress = () => {
    openDownloadSheet({
      title: 'Share Notification Event',
      mimeType: 'text/plain',
      contents: entry?.raw ?? JSON.stringify(item.server, null, 2),
      mode: 'text',
    });
  };

  const statusLabel = STATUS_LABELS[item.status];
  const hasStatusIcon = statusLabel !== undefined;
  const styles = useMemo(
    () =>
      StyleSheet.create({
        title: {
          ...commonStyles.fontSizeLabel,
          ...commonStyles.onBackground,
        },
        description: {
          ...commonStyles.fontSizeDefault,
          ...commonStyles.onBackground,
        },
        item: {
          ...commonStyles.paddingHorizontalSmall,
          ...commonStyles.paddingVerticalZero,
        },
        // A flagged row has a leading icon, which needs a gap before the text; other rows sit flush left.
        content: {
          ...(hasStatusIcon ? commonStyles.paddingLeftSmall : commonStyles.paddingLeftZero),
          ...commonStyles.paddingRightZero,
        },
        icon: {
          ...commonStyles.paddingTopSmall,
        },
      }),
    [commonStyles, hasStatusIcon],
  );

  const statusIcon = useMemo(() => {
    if (item.status === 'missed') {
      return <AppIcon icon={AppIcons.notificationMissed} color={theme.colors.tertiary} style={styles.icon} />;
    }
    if (item.status === 'notOnServer') {
      return <AppIcon icon={AppIcons.notificationNotOnServer} color={theme.colors.error} style={styles.icon} />;
    }
    return undefined;
  }, [item.status, styles.icon, theme.colors.error, theme.colors.tertiary]);

  return (
    <List.Item
      title={`${item.timestamp.toLocaleString()} · ${NotificationTypeData.getTitle(item.type)}${isOtherAccount ? ` · ${otherAccountName}` : ''}${statusLabel ? ` · ${statusLabel}` : ''}`}
      titleNumberOfLines={0}
      description={item.info}
      left={statusIcon ? () => statusIcon : undefined}
      descriptionNumberOfLines={0}
      titleStyle={styles.title}
      descriptionStyle={styles.description}
      style={styles.item}
      contentStyle={styles.content}
      onPress={handlePress}
      onLongPress={handleLongPress}
    />
  );
};
