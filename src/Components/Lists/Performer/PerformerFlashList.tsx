import type {FlashListRef} from '@shopify/flash-list';
import React, {
  forwardRef,
  type Ref,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {type RefreshControlProps, StyleSheet, View} from 'react-native';

import {PerformerHeaderCard} from '#src/Components/Cards/Performer/PerformerHeaderCard';
import {AppFlashList} from '#src/Components/Lists/AppFlashList';
import type {GridPlaceHandle, GridStart} from '#src/Components/Lists/GridSwapView';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useColumnWidth} from '#src/Hooks/Layout/useColumnWidth';
import {useGridScrollAnchor} from '#src/Hooks/List/useGridScrollAnchor';
import {getGridColumnCount} from '#src/Libraries/Layout/GridColumns';
import {getGridPlaceIndex} from '#src/Libraries/List/GridScrollAnchor';
import type {PerformerHeaderData} from '#src/Structs/ControllerStructs';

interface PerformerFlashListProps {
  items: PerformerHeaderData[];
  refreshControl?: React.ReactElement<RefreshControlProps>;
  handleLoadNext?: () => void;
  renderListHeader?: React.ComponentType<any>;
  /** Passed to each card. Should be a stable reference. */
  onPress: (header: PerformerHeaderData) => void;
  /** The number of columns, for a caller that works it out. Otherwise as many as fit the reading column. */
  columns?: number;
  /** The padding after the last column of a tablet's grid, for columns that do not fill it. */
  endPadding?: number;
  /** Where to start, instead of at the top. Read once. */
  start?: GridStart;
  /** Called when the cards are drawn and in place. */
  onReady?: () => void;
  /** Tells where the reader is in the grid, for `GridSwapView`. */
  placeRef?: Ref<GridPlaceHandle> | null;
  /** The ID, in lowercase, of the performer open in the pane beside the grid. */
  openPerformerID?: string;
  /** Comes back to the same performers when the screen is mounted again. Different for each list. */
  restoreKey?: string;
  /** Keeps the scroll buttons above the screen's floating button. */
  scrollButtonRaised?: boolean;
}

/**
 * Grid of performer cards, shared by the performer list and search screens. Always at least two
 * columns; a tablet fits as many as `gridMinItemWidth` allows, and a phone always has two. A column count change remounts the list and keeps the user's place (useGridScrollAnchor).
 */
const PerformerFlashListInner = (
  {
    items,
    refreshControl,
    handleLoadNext,
    renderListHeader,
    onPress,
    columns,
    endPadding,
    start,
    onReady,
    placeRef,
    openPerformerID,
    restoreKey,
    scrollButtonRaised,
  }: PerformerFlashListProps,
  ref: React.ForwardedRef<FlashListRef<PerformerHeaderData>>,
) => {
  const {commonStyles, layout} = useStyles();
  const columnWidth = useColumnWidth('reading');
  const {isCompact} = useFormFactor();
  // Compact (every phone, at any width) keeps the two column phone grid; only wider classes fit more.
  const numColumns = isCompact
    ? 2
    : (columns ?? getGridColumnCount({width: columnWidth, minItemWidth: layout.gridMinItemWidth, minColumns: 2}));
  const {listKey, initialScrollIndex, onViewableItemsChanged, viewabilityConfig, getVisibleIndices} =
    useGridScrollAnchor(numColumns, restoreKey);
  const listRef = useRef<FlashListRef<PerformerHeaderData>>(null);
  useImperativeHandle(ref, () => listRef.current as FlashListRef<PerformerHeaderData>, []);

  // Where the list really is. FlashList's own record is wrong after an initial scroll that had nowhere to go: it takes the
  // starting row's position, and no scroll event corrects it.
  const scrollOffset = useRef(0);
  const handleScrollOffset = useCallback((offset: number) => {
    scrollOffset.current = offset;
  }, []);

  // Only the first render's values count: a list starts once.
  const [initial] = useState(
    () =>
      start && {
        index: Math.floor(start.itemIndex / numColumns) * numColumns,
        params: {viewOffset: -start.top},
      },
  );

  useImperativeHandle(
    placeRef,
    () => ({
      getPlace: isOpen => {
        const list = listRef.current;
        const itemIndex = getGridPlaceIndex(getVisibleIndices(), index => {
          const id = items[index]?.id;
          return !!id && isOpen(id);
        });
        const itemLayout = itemIndex === undefined ? undefined : list?.getLayout(itemIndex);
        if (!list || !itemLayout || itemIndex === undefined) {
          return undefined;
        }
        // The header is above the first row, and the offset counts it.
        return {itemIndex, top: itemLayout.y + list.getFirstItemOffset() - scrollOffset.current};
      },
    }),
    [getVisibleIndices, items],
  );

  // A list with no rows never reports that it has loaded.
  const isEmpty = items.length === 0;
  useEffect(() => {
    if (isEmpty) {
      onReady?.();
    }
  }, [isEmpty, onReady]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        // Cells and the list pad by the same amount, so the margin at the edges matches the gap between cards.
        cardContainer: {
          ...commonStyles.paddingSmall,
        },
        listContent: {
          ...commonStyles.paddingHorizontalSmall,
          ...(endPadding !== undefined && {paddingRight: endPadding}),
        },
        // The header spans the list and not just the columns, so what it centers is centered on the screen.
        header: {
          marginRight: endPadding === undefined ? 0 : commonStyles.paddingHorizontalSmall.paddingRight - endPadding,
        },
      }),
    [commonStyles.paddingSmall, commonStyles.paddingHorizontalSmall, endPadding],
  );

  const renderItem = useCallback(
    ({item, index}: {item: PerformerHeaderData; index: number}) => {
      return (
        <View key={`performer-${item.name}-${index}`} style={styles.cardContainer}>
          <PerformerHeaderCard
            header={item}
            onPress={onPress}
            isOpen={!!openPerformerID && item.id?.toLowerCase() === openPerformerID}
          />
        </View>
      );
    },
    [styles.cardContainer, onPress, openPerformerID],
  );

  /** The caller's header, as wide as the list. */
  const renderHeader = useCallback(() => {
    const Header = renderListHeader;
    return Header ? (
      <View style={styles.header}>
        <Header />
      </View>
    ) : null;
  }, [renderListHeader, styles.header]);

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
      initialScrollIndex={initial ? initial.index : initialScrollIndex}
      initialScrollIndexParams={initial?.params}
      onLoad={onReady}
      onScrollOffset={handleScrollOffset}
      extraData={openPerformerID}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={viewabilityConfig}
      ref={listRef}
      renderItem={renderItem}
      data={items}
      keyExtractor={keyExtractor}
      handleLoadNext={handleLoadNext}
      refreshControl={refreshControl}
      renderListHeader={renderHeader}
      renderListFooter={renderListFooter}
      numColumns={numColumns}
      scrollsToTop={false}
      scrollButtonRaised={scrollButtonRaised}
      contentContainerStyle={isCompact ? undefined : styles.listContent}
    />
  );
};

export const PerformerFlashList = forwardRef(PerformerFlashListInner) as (
  props: PerformerFlashListProps & {ref?: React.ForwardedRef<FlashListRef<PerformerHeaderData>>},
) => ReturnType<typeof PerformerFlashListInner>;
