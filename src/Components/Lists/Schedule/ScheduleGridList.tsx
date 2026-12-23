import {FlashList, type FlashListRef} from '@shopify/flash-list';
import React, {
  type ReactElement,
  type ReactNode,
  type RefObject,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type RefreshControlProps,
  View,
} from 'react-native';

import {TimeDivider} from '#src/Components/Lists/Dividers/TimeDivider';
import {LoadingNextFooter} from '#src/Components/Lists/Footers/LoadingNextFooter';
import {ScheduleGridRowView} from '#src/Components/Lists/Schedule/ScheduleGridRowView';
import {ScheduleLongItemsStrip} from '#src/Components/Lists/Schedule/ScheduleLongItemsStrip';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useScreenBottomInset} from '#src/Context/Contexts/ScreenBottomInsetContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAvailableWidth} from '#src/Hooks/Layout/useAvailableWidth';
import {getDayMarker, getTimeMarker} from '#src/Libraries/DateTime';
import type {ScheduleListItem} from '#src/Libraries/Outbox/OutboxSchedule';
import {getScheduleListTimeSeparatorID} from '#src/Libraries/Schedule';
import {
  buildGridRows,
  findRowForItemIndex,
  getGridColumnCount,
  type GridRow,
  partitionLongItems,
} from '#src/Libraries/ScheduleGridRows';
import type {ScheduleFlatListSeparator} from '#src/Types';

/** Stable, so FlashList does not re-register the viewability tracker every render. */
const viewabilityConfig = {itemVisiblePercentThreshold: 1};

/** What the parent's scroll-to-now needs of a list: the two scrolls it uses, which a FlashList also has. */
interface ScheduleScrollHandle {
  scrollToOffset: (params: {offset: number; animated?: boolean}) => void;
  scrollToIndex: (params: {index: number; viewOffset?: number; animated?: boolean}) => void | Promise<void>;
}

interface ScheduleGridListProps<TItem> {
  items: TItem[];
  /** The compact card for an item, with its actions menu. Called for the grid and for the strip. */
  renderCard: (item: TItem) => ReactElement;
  getItemKey: (item: TItem) => string;
  /** How the start times divide the list: by time, by day, or not at all. */
  separator?: ScheduleFlatListSeparator;
  /** When true, labels include the day of the week. */
  showDayInDividers?: boolean;
  /** Fold long items into one strip above the grid. Off for a list that spans several days. */
  foldLongItems?: boolean;
  /** Replaces the default header (the strip and the first divider). */
  listHeader?: ReactElement;
  /** Content above the strip. */
  headerContent?: ReactElement;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  /**
   * Receives the scroll handle, in terms of the items of `items`: it scrolls to the row the item is in, whatever the
   * number of columns. The same ref the plain list takes.
   */
  listRef?: RefObject<ScheduleScrollHandle | null>;
  onScrollThreshold?: (condition: boolean) => void;
  handleLoadNext?: () => void;
  hasNextPage?: boolean;
  extraData?: unknown;
  overScroll?: boolean;
}

/**
 * The schedule and LFG lists on a tablet: compact cards several to a row, under the start time they share, with the
 * long items folded into a strip at the top. Rows are the list's items, built by `buildGridRows`, and the number of
 * columns follows the width the list really has (the Your day panel takes some of it). FlashList's own `numColumns` is
 * not used: it drops separators.
 *
 * A change of column count rebuilds the rows, and the list scrolls to the row the first visible card is now in, so
 * rotating or opening the rail does not lose the reader's place. Scroll-to-now is offered through `listRef` in terms
 * of the items it was given.
 */
export const ScheduleGridList = <TItem extends ScheduleListItem>({
  items,
  renderCard,
  getItemKey,
  separator = 'time',
  showDayInDividers = true,
  foldLongItems = false,
  listHeader,
  headerContent,
  refreshControl,
  listRef,
  onScrollThreshold,
  handleLoadNext,
  hasNextPage,
  extraData,
  overScroll,
}: ScheduleGridListProps<TItem>) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {appConfig} = useConfig();
  const timeZoneLabelMode = appConfig.schedule.timeZoneLabelMode;
  const bottomInset = useScreenBottomInset();
  const flashRef = useRef<FlashListRef<GridRow<TItem>>>(null);
  const fallbackWidth = useAvailableWidth();
  // What the list was given to lay out in. Until it has been measured, the window less the rail stands in for it.
  const [measuredWidth, setMeasuredWidth] = useState<number | undefined>(undefined);
  const columns = getGridColumnCount(measuredWidth ?? fallbackWidth);

  // The first visible row's first card, as a position in `items`. A holder, not state: scrolling must not re-render.
  const [anchor] = useState<{itemIndex: number | undefined}>(() => ({itemIndex: undefined}));

  const {regular, long} = useMemo(() => partitionLongItems(items, foldLongItems), [items, foldLongItems]);

  const getGroupKey = useCallback(
    (item: TItem): string => {
      if (separator === 'none') {
        return '';
      }
      if (!item.startTime || !item.timeZoneID) {
        return 'unknown';
      }
      return separator === 'day'
        ? (getDayMarker(item.startTime, item.timeZoneID, showDayInDividers) ?? 'unknown')
        : getScheduleListTimeSeparatorID(item.startTime, item.timeZoneID);
    },
    [separator, showDayInDividers],
  );
  const groupOptions = useMemo(() => ({getGroupKey, getItemKey}), [getGroupKey, getItemKey]);

  const rows = useMemo(() => buildGridRows(regular, columns, groupOptions), [regular, columns, groupOptions]);
  const longRows = useMemo(
    () => buildGridRows(long, columns, {getGroupKey: () => '', getItemKey}),
    [long, columns, getItemKey],
  );

  // A change of column count rebuilds every row, so the reader's place is put back: scroll to the row the first visible
  // card is in now. The rows are read through a ref so that only a new column count, and not every new row, does it.
  const rowsRef = useRef(rows);
  useEffect(() => {
    rowsRef.current = rows;
  });
  const previousColumns = useRef(columns);
  useEffect(() => {
    if (previousColumns.current === columns) {
      return;
    }
    previousColumns.current = columns;
    if (anchor.itemIndex === undefined) {
      return;
    }
    const rowIndex = findRowForItemIndex(rowsRef.current, anchor.itemIndex);
    if (rowIndex !== undefined) {
      void flashRef.current?.scrollToIndex({index: rowIndex, animated: false});
    }
  }, [columns, anchor]);

  useImperativeHandle(
    listRef,
    () => ({
      scrollToOffset: params => flashRef.current?.scrollToOffset(params),
      scrollToIndex: ({index, ...rest}) => {
        const rowIndex = findRowForItemIndex(rows, index);
        if (rowIndex === undefined) {
          return flashRef.current?.scrollToOffset({offset: 0, animated: rest.animated});
        }
        return flashRef.current?.scrollToIndex({index: rowIndex, ...rest});
      },
    }),
    [rows],
  );

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    setMeasuredWidth(event.nativeEvent.layout.width);
  }, []);

  const handleViewableItemsChanged = useCallback(
    ({viewableItems}: {viewableItems: {item: GridRow<TItem>; index?: number | null}[]}) => {
      const first = viewableItems.reduce<{item: GridRow<TItem>; index: number} | undefined>((best, v) => {
        const index = v.index ?? Number.MAX_SAFE_INTEGER;
        return best === undefined || index < best.index ? {item: v.item, index} : best;
      }, undefined);
      anchor.itemIndex = first?.item.cells[0]?.index;
    },
    [anchor],
  );

  const getLabel = useCallback(
    (row: GridRow<TItem>): string => {
      const item = row.cells[0].item;
      if (separator === 'none' || !item.startTime || !item.timeZoneID) {
        return '';
      }
      return separator === 'day'
        ? (getDayMarker(item.startTime, item.timeZoneID, showDayInDividers) ?? '')
        : getTimeMarker(item.startTime, item.timeZoneID, showDayInDividers, timeZoneLabelMode);
    },
    [separator, showDayInDividers, timeZoneLabelMode],
  );

  const renderItem = useCallback(
    ({item}: {item: GridRow<TItem>}) => (
      <ScheduleGridRowView
        row={item}
        columns={columns}
        label={getLabel(item)}
        showTimeColumn={separator !== 'none'}
        renderCard={renderCard}
        getItemKey={getItemKey}
      />
    ),
    [columns, getLabel, separator, renderCard, getItemKey],
  );

  const keyExtractor = useCallback((row: GridRow<TItem>) => row.key, []);

  const renderListHeader = useCallback((): ReactNode => {
    if (listHeader) {
      return listHeader;
    }
    return (
      <>
        {headerContent}
        {long.length > 0 && (
          <ScheduleLongItemsStrip
            items={long.map(cell => cell.item)}
            rows={longRows}
            columns={columns}
            renderCard={renderCard}
            getItemKey={getItemKey}
          />
        )}
        {items.length === 0 && <TimeDivider label={'No items to display'} />}
      </>
    );
  }, [listHeader, headerContent, long, longRows, columns, renderCard, getItemKey, items.length]);

  const renderListFooter = useCallback(() => {
    return (
      <>
        {hasNextPage ? <LoadingNextFooter /> : null}
        {overScroll ? <View style={{height: styleDefaults.overScrollHeight}} /> : null}
      </>
    );
  }, [hasNextPage, overScroll, styleDefaults.overScrollHeight]);

  const handleScroll = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      onScrollThreshold?.(event.nativeEvent.contentOffset.y > styleDefaults.listScrollThreshold);
    },
    [onScrollThreshold, styleDefaults.listScrollThreshold],
  );

  const contentStyle = useMemo(() => ({paddingBottom: bottomInset}), [bottomInset]);

  return (
    <View style={commonStyles.flex} onLayout={handleLayout}>
      {measuredWidth !== undefined && (
        <FlashList<GridRow<TItem>>
          ref={flashRef}
          data={rows}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          onViewableItemsChanged={handleViewableItemsChanged}
          viewabilityConfig={viewabilityConfig}
          refreshControl={refreshControl}
          ListHeaderComponent={renderListHeader}
          ListFooterComponent={renderListFooter}
          contentContainerStyle={contentStyle}
          onScroll={handleScroll}
          onEndReached={handleLoadNext}
          extraData={extraData}
          scrollsToTop={false}
          maintainVisibleContentPosition={{disabled: true}}
        />
      )}
    </View>
  );
};
