import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Button, Text} from 'react-native-paper';
import {v4 as uuidv4} from 'uuid';

import {ListItem} from '#src/Components/Lists/ListItem';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useOutboxSessionID, usePendingContentEnabled} from '#src/Hooks/Outbox/useOutbox';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {alertDiscardOutboxItem} from '#src/Libraries/Alerts/OutboxAlerts';
import {getOutboxStatusText} from '#src/Libraries/Outbox/DraftsList';
import {getOutboxKind} from '#src/Libraries/Outbox/OutboxKinds';
import type {OutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import {OutboxStore} from '#src/Libraries/Outbox/OutboxStore';

interface OutboxListItemProps {
  item: OutboxItem;
}

/**
 * One piece of content that has not reached the server: what it is, where it stands, and the buttons to
 * send it, change it or throw it away.
 */
export const OutboxListItem = ({item}: OutboxListItemProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const sessionID = useOutboxSessionID();
  const automatic = usePendingContentEnabled();
  const openPath = useOpenPath();
  const kind = getOutboxKind(item);
  const title = kind.getTitle(item);
  const summary = kind.getSummary(item);
  const sending = item.state === 'sending';

  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          backgroundColor: theme.colors.background,
          ...commonStyles.paddingRightSmall,
        },
        title: commonStyles.bold,
        buttons: {
          ...commonStyles.flexRow,
          ...commonStyles.flexWrap,
        },
      }),
    [commonStyles, theme.colors.background],
  );

  /**
   * Queues the item for sending now. After a conflict the server will never return content for the old
   * key again, so the send gets a new one.
   */
  const onSend = () => {
    if (sessionID) {
      const newKey = item.lastError?.kind === 'conflict' ? uuidv4() : undefined;
      void OutboxStore.requestSend(sessionID, item.id, newKey);
    }
  };

  const onDiscard = () => {
    alertDiscardOutboxItem(title, item.outcomeUnknown, () => {
      if (sessionID) {
        void OutboxStore.remove(sessionID, item.id);
      }
    });
  };

  const getDescription = () => (
    <View>
      <Text variant={'bodyMedium'}>{kind.label}</Text>
      {summary !== undefined && (
        <Text variant={'bodyMedium'} numberOfLines={2}>
          {summary}
        </Text>
      )}
      <Text variant={'bodyMedium'} testID={`outbox-${item.id}-status`}>
        {getOutboxStatusText(item, automatic)}
      </Text>
      <Text variant={'bodyMedium'}>
        Saved <RelativeTimeTag date={new Date(item.updatedAt)} variant={'bodyMedium'} />
      </Text>
      <View style={styles.buttons}>
        <Button mode={'text'} compact={true} disabled={sending} onPress={onSend} testID={'outboxSend-button'}>
          Send Now
        </Button>
        <Button
          mode={'text'}
          compact={true}
          disabled={sending || item.outcomeUnknown}
          onPress={() => openPath(kind.getEditPath(item))}
          testID={'outboxEdit-button'}>
          Edit
        </Button>
        <Button mode={'text'} compact={true} disabled={sending} onPress={onDiscard} testID={'outboxDiscard-button'}>
          Discard
        </Button>
      </View>
    </View>
  );

  return (
    <ListItem
      testID={`outbox-${item.id}`}
      style={styles.item}
      title={title}
      titleStyle={styles.title}
      titleNumberOfLines={1}
      description={getDescription}
    />
  );
};
