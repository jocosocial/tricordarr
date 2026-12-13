import type {FlashListRef} from '@shopify/flash-list';
import React, {forwardRef, useCallback, useMemo} from 'react';
import {type RefreshControlProps, StyleSheet, View} from 'react-native';

import {PerformerHeaderCard} from '#src/Components/Cards/Performer/PerformerHeaderCard';
import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useColumnWidth} from '#src/Hooks/Layout/useColumnWidth';
import {useGridScrollAnchor} from '#src/Hooks/List/useGridScrollAnchor';
import type {PerformerHeaderData} from '#src/Structs/ControllerStructs';

interface PerformerFlashListProps {
  items: PerformerHeaderData[];
  refreshControl?: React.ReactElement<RefreshControlProps>;
  handleLoadNext?: () => void;
  renderListHeader?: React.ComponentType<any>;
  /** Passed to each card. Should be a stable reference. */
  onPress: (header: PerformerHeaderData) => void;
}

/**
 * Grid of performer cards, shared by the performer list and search screens. Always at least two
 * columns; wider content columns on a tablet fit more, a phone always has two. A column count change remounts the list
 * and keeps the user's place (useGridScrollAnchor).
 */
const PerformerFlashListInner = (
  {items, refreshControl, handleLoadNext, renderListHeader, onPress}: PerformerFlashListProps,
  ref: React.ForwardedRef<FlashListRef<PerformerHeaderData>>,
) => {
  const {commonStyles, layout} = useStyles();
  const columnWidth = useColumnWidth('reading');
  const {isCompact} = useFormFactor();
  // Compact (every phone, at any width) keeps the two column phone grid; only wider classes fit more.
  const numColumns = isCompact ? 2 : Math.max(2, Math.floor(columnWidth / layout.gridMinItemWidth));
  const {listKey, initialScrollIndex, onViewableItemsChanged, viewabilityConfig} = useGridScrollAnchor(numColumns);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        cardContainer: {
          ...commonStyles.paddingSmall,
        },
      }),
    [commonStyles.paddingSmall],
  );

  const renderItem = useCallback(
    ({item, index}: {item: PerformerHeaderData; index: number}) => {
      return (
        <View key={`performer-${item.name}-${index}`} style={styles.cardContainer}>
          <PerformerHeaderCard header={item} onPress={onPress} />
        </View>
      );
    },
    [styles.cardContainer, onPress],
  );

  /**
   * Bottom spacer so the last row of cards can scroll fully into view.
   */
  const renderListFooter = useCallback(() => {
    return <View style={commonStyles.overscroll} />;
  }, [commonStyles.overscroll]);

  const keyExtractor = useCallback((item: PerformerHeaderData, index: number) => {
    return item.id || `performer-${item.name}-${index}`;
  }, []);

  return (
    <AppFlashList<PerformerHeaderData>
      key={listKey}
      initialScrollIndex={initialScrollIndex}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={viewabilityConfig}
      ref={ref}
      renderItem={renderItem}
      data={items}
      keyExtractor={keyExtractor}
      handleLoadNext={handleLoadNext}
      refreshControl={refreshControl}
      renderListHeader={renderListHeader}
      renderListFooter={renderListFooter}
      numColumns={numColumns}
    />
  );
};

export const PerformerFlashList = forwardRef(PerformerFlashListInner) as (
  props: PerformerFlashListProps & {ref?: React.ForwardedRef<FlashListRef<PerformerHeaderData>>},
) => ReturnType<typeof PerformerFlashListInner>;
