import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {ListItem} from '#src/Components/Lists/ListItem';
import {canEditOutboxItem, OutboxListItemSwipeable} from '#src/Components/Swipeables/OutboxListItemSwipeable';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {usePendingContentEnabled} from '#src/Hooks/Outbox/useOutbox';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {getOutboxStatusText} from '#src/Libraries/Outbox/DraftsList';
import {getOutboxKind} from '#src/Libraries/Outbox/OutboxKinds';
import type {OutboxItem} from '#src/Libraries/Outbox/OutboxSchema';

interface OutboxListItemProps {
  item: OutboxItem;
}

/**
 * One piece of content that has not reached the server: what it is and where it stands. Swiping the row
 * gives the actions (send, edit and discard); tapping it opens it for editing when it can be edited.
 */
export const OutboxListItem = ({item}: OutboxListItemProps) => {
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const automatic = usePendingContentEnabled();
  const openPath = useOpenPath();
  const kind = getOutboxKind(item);
  const summary = kind.getSummary(item);

  // The row needs an opaque background, or the swipe panels show through it.
  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          backgroundColor: theme.colors.background,
          ...commonStyles.paddingRightSmall,
        },
        title: commonStyles.bold,
      }),
    [commonStyles, theme.colors.background],
  );

  const getDescription = () => (
    <View>
      <Text variant={'bodyMedium'}>{kind.getLabel(item)}</Text>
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
    </View>
  );

  return (
    <OutboxListItemSwipeable key={item.id} item={item}>
      <ListItem
        testID={`outbox-${item.id}`}
        style={styles.item}
        title={kind.getTitle(item)}
        titleStyle={styles.title}
        titleNumberOfLines={1}
        description={getDescription}
        onPress={canEditOutboxItem(item) ? () => openPath(kind.getEditPath(item)) : undefined}
      />
    </OutboxListItemSwipeable>
  );
};
