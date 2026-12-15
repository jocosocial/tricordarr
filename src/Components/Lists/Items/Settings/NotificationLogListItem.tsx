import React from 'react';

import {LogListItem} from '#src/Components/Lists/Items/Settings/LogListItem';
import {useDownloadSheet} from '#src/Context/Contexts/DownloadSheetContext';
import {useLinking} from '#src/Context/Contexts/LinkingContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {AppIcons} from '#src/Enums/Icons';
import {accountName} from '#src/Libraries/Account';
import type {NotificationLogItem} from '#src/Libraries/NotificationLog/merging';
import {appUrl} from '#src/Libraries/UrlParser';
import {NotificationTypeData} from '#src/Structs/SocketStructs';

interface NotificationLogListItemProps {
  item: NotificationLogItem;
}

/**
 * A single row in the NotificationLogScreen list, drawn by LogListItem: long-press shares the raw socket
 * payload (or the server's entry, for an event this device never received) via the download
 * sheet. An event that another account received is labelled with that account and does not open,
 * since its content belongs to that account's session. A row the device missed, or that the
 * server has no record of, carries a leading icon saying so.
 */
export const NotificationLogListItem = ({item}: NotificationLogListItemProps) => {
  const entry = item.local;
  const {theme} = useAppTheme();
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

  // Only these statuses are flagged, by a leading icon.
  const leftIcon =
    item.status === 'missed'
      ? AppIcons.notificationMissed
      : item.status === 'notOnServer'
        ? AppIcons.notificationNotOnServer
        : undefined;

  return (
    <LogListItem
      title={`${item.timestamp.toLocaleString()} · ${NotificationTypeData.getTitle(item.type)}${isOtherAccount ? ` · ${otherAccountName}` : ''}`}
      description={item.info}
      leftIcon={leftIcon}
      leftIconColor={theme.colors.error}
      onPress={handlePress}
      onLongPress={handleLongPress}
    />
  );
};
