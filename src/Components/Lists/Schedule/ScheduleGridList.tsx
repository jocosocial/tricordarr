import {FlashList, type FlashListRef} from '@shopify/flash-list';
import React, {
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useCallback,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {type NativeScrollEvent, type NativeSyntheticEvent, type RefreshControlProps, View} from 'react-native';

import {TimeDivider} from '#src/Components/Lists/Dividers/TimeDivider';
import {LoadingNextFooter} from '#src/Components/Lists/Footers/LoadingNextFooter';
import {
  type GridArrangement,
  type GridPlaceHandle,
  type GridStart,
  GridSwapView,
} from '#src/Components/Lists/GridSwapView';
import {ScheduleGridRowView} from '#src/Components/Lists/Schedule/ScheduleGridRowView';
import {useScreenBottomInset} from '#src/Context/Contexts/ScreenBottomInsetContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {TimeZoneLabelMode} from '#src/Enums/TimeZoneLabelMode';
import {useAvailableWidth} from '#src/Hooks/Layout/useAvailableWidth';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {getTimeMarker} from '#src/Libraries/DateTime';
import type {ScheduleListItem} from '#src/Libraries/Outbox/OutboxSchedule';
import {getScheduleListDay, getScheduleListTimeSeparatorID} from '#src/Libraries/Schedule';
import {
  buildGridRows,
  findGridAnchorItem,
  findRowForItemIndex,
  getGridCardWidth,
  getGridColumnCount,
  type GridRow,
} from '#src/Libraries/ScheduleGridRows';
import {useListPaneWidthBesideDetail} from '#src/Navigation/Split/Panes';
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
  /** The card for an item, with its actions menu. */
  renderCard: (item: TItem) => ReactElement;
  getItemKey: (item: TItem) => string;
  /**
   * How the start times divide the list: by time, by day, or not at all. A day is a band across the cards, for a list
   * that spans the cruise; a time is a column beside them.
   */
  separator?: ScheduleFlatListSeparator;
  /** When true, labels include the day of the week. */
  showDayInDividers?: boolean;
  /** Replaces the default header. */
  listHeader?: ReactElement;
  /** Content above the first row. */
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
  /** The key, in lowercase, of the item open in the pane beside the list. It stays in view as the pane comes and goes. */
  openItemKey?: string;
}

/** What the list needs of one arrangement: the parent's scrolls, and where the reader is in it. */
type GridArrangementHandle = ScheduleScrollHandle & GridPlaceHandle;

interface ScheduleGridArrangementProps<TItem> extends Omit<ScheduleGridListProps<TItem>, 'listRef' | 'openItemKey'> {
  ref: Ref<GridArrangementHandle> | null;
  columns: number;
  /** The width of every card in dp. */
  cardWidth: number;
  /** Where to start, instead of at the top. Read once. */
  start?: GridStart;
  /** Called when the rows are drawn and in place. */
  onReady?: () => void;
}

/**
 * The list with a fixed number of columns. Its rows are the list's items, built by `buildGridRows`. FlashList's own
 * `numColumns` is not used: it drops separators.
 */
const ScheduleGridArrangement = <TItem extends ScheduleListItem>({
  ref,
  columns,
  cardWidth,
  start,
  onReady,
  items,
  renderCard,
  getItemKey,
  separator = 'time',
  showDayInDividers = true,
  listHeader,
  headerContent,
  refreshControl,
  onScrollThreshold,
  handleLoadNext,
  hasNextPage,
  extraData,
  overScroll,
}: ScheduleGridArrangementProps<TItem>) => {
  const {styleDefaults} = useStyles();
  const bottomInset = useScreenBottomInset();
  const {dayBoundaryHour} = useServerProfile();
  const flashRef = useRef<FlashListRef<GridRow<TItem>>>(null);

  // Where the list really is. FlashList's own record is wrong after an initial scroll that had nowhere to go: it takes the
  // starting row's position, and no scroll event corrects it.
  const scrollOffset = useRef(0);

  // The rows on screen, top to bottom. A holder, not state: scrolling must not re-render.
  const [visible] = useState<{rows: GridRow<TItem>[]}>(() => ({rows: []}));

  const getGroupKey = useCallback(
    (item: TItem): string => {
      if (separator === 'none') {
        return '';
      }
      if (!item.startTime || !item.timeZoneID) {
        return 'unknown';
      }
      return separator === 'day'
        ? getScheduleListDay(item.startTime, item.timeZoneID, dayBoundaryHour).key
        : getScheduleListTimeSeparatorID(item.startTime, item.timeZoneID);
    },
    [separator, dayBoundaryHour],
  );
  const groupOptions = useMemo(() => ({getGroupKey, getItemKey}), [getGroupKey, getItemKey]);

  const rows = useMemo(() => buildGridRows(items, columns, groupOptions), [items, columns, groupOptions]);

  // Only the first render's values count: a list starts once.
  const [initial] = useState(() => ({
    rowIndex: start && findRowForItemIndex(rows, start.itemIndex),
    params: {viewOffset: -(start?.top ?? 0)},
  }));

  useImperativeHandle(
    ref,
    () => ({
      scrollToOffset: params => flashRef.current?.scrollToOffset(params),
      scrollToIndex: ({index, ...rest}) => {
        const rowIndex = findRowForItemIndex(rows, index);
        if (rowIndex === undefined) {
          return flashRef.current?.scrollToOffset({offset: 0, animated: rest.animated});
        }
        return flashRef.current?.scrollToIndex({index: rowIndex, ...rest});
      },
      getPlace: isOpen => {
        const list = flashRef.current;
        const itemIndex = findGridAnchorItem(visible.rows, item => isOpen(getItemKey(item)));
        const rowIndex = itemIndex === undefined ? undefined : findRowForItemIndex(rows, itemIndex);
        const layout = rowIndex === undefined ? undefined : list?.getLayout(rowIndex);
        if (!list || !layout || itemIndex === undefined) {
          return undefined;
        }
        // The header is above the first row, and the offset counts it.
        return {itemIndex, top: layout.y + list.getFirstItemOffset() - scrollOffset.current};
      },
    }),
    [rows, visible, getItemKey],
  );

  const handleViewableItemsChanged = useCallback(
    ({viewableItems}: {viewableItems: {item: GridRow<TItem>}[]}) => {
      visible.rows = viewableItems.map(v => v.item).sort((a, b) => a.cells[0].index - b.cells[0].index);
    },
    [visible],
  );

  const getLabel = useCallback(
    (row: GridRow<TItem>): string => {
      const item = row.cells[0].item;
      if (separator === 'none' || !item.startTime || !item.timeZoneID) {
        return '';
      }
      return separator === 'day'
        ? getScheduleListDay(item.startTime, item.timeZoneID, dayBoundaryHour, showDayInDividers).label
        : // Every card says its time zone, and the column is too narrow to say it again.
          getTimeMarker(item.startTime, item.timeZoneID, showDayInDividers, TimeZoneLabelMode.hidden);
    },
    [separator, showDayInDividers, dayBoundaryHour],
  );

  const renderItem = useCallback(
    ({item}: {item: GridRow<TItem>}) => (
      <ScheduleGridRowView
        row={item}
        cardWidth={cardWidth}
        label={getLabel(item)}
        labelPlacement={separator === 'time' ? 'column' : separator === 'day' ? 'band' : 'none'}
        renderCard={renderCard}
        getItemKey={getItemKey}
      />
    ),
    [cardWidth, getLabel, separator, renderCard, getItemKey],
  );

  const keyExtractor = useCallback((row: GridRow<TItem>) => row.key, []);

  const renderListHeader = useCallback((): ReactNode => {
    if (listHeader) {
      return listHeader;
    }
    return (
      <>
        {headerContent}
        {items.length === 0 && <TimeDivider label={'No items to display'} />}
      </>
    );
  }, [listHeader, headerContent, items.length]);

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
      scrollOffset.current = event.nativeEvent.contentOffset.y;
      onScrollThreshold?.(event.nativeEvent.contentOffset.y > styleDefaults.listScrollThreshold);
    },
    [onScrollThreshold, styleDefaults.listScrollThreshold],
  );

  const contentStyle = useMemo(() => ({paddingBottom: bottomInset}), [bottomInset]);

  // A list with no rows never reports that it has loaded.
  const isEmpty = rows.length === 0;
  useEffect(() => {
    if (isEmpty) {
      onReady?.();
    }
  }, [isEmpty, onReady]);

  return (
    <FlashList<GridRow<TItem>>
      ref={flashRef}
      data={rows}
      renderItem={renderItem}
      keyExtractor={keyExtractor}
      initialScrollIndex={initial.rowIndex}
      initialScrollIndexParams={initial.params}
      onLoad={onReady}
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
  );
};

/**
 * The schedule and LFG lists on a tablet: the phone's cards several to a row, under the start time they share.
 * `GridSwapView` changes the number of columns without a jump or a blank, and the cards are the same size with a pane open
 * beside the list as without one.
 *
 * Scroll-to-now is offered through `listRef` in terms of the items it was given.
 */
export const ScheduleGridList = <TItem extends ScheduleListItem>({
  listRef,
  openItemKey,
  refreshControl,
  onScrollThreshold,
  handleLoadNext,
  ...listProps
}: ScheduleGridListProps<TItem>) => {
  const shownRef = useRef<GridArrangementHandle>(null);

  useImperativeHandle(
    listRef,
    () => ({
      scrollToOffset: params => shownRef.current?.scrollToOffset(params),
      scrollToIndex: params => shownRef.current?.scrollToIndex(params),
    }),
    [],
  );

  const besideWidth = useListPaneWidthBesideDetail();
  const availableWidth = useAvailableWidth();
  const hasTimeColumn = (listProps.separator ?? 'time') === 'time';
  // Where no pane opens beside the list, its own width is all there is to fill.
  const getCardWidth = useCallback(
    (width: number) =>
      getGridCardWidth({fullWidth: besideWidth === undefined ? width : availableWidth, besideWidth, hasTimeColumn}),
    [availableWidth, besideWidth, hasTimeColumn],
  );
  const getColumns = useCallback(
    (width: number) => getGridColumnCount(width, getCardWidth(width), hasTimeColumn),
    [getCardWidth, hasTimeColumn],
  );

  // Only the grid on screen reports its scrolling and loads more.
  const renderGrid = ({ref, columns, width, start, onReady}: GridArrangement<GridArrangementHandle>) => (
    <ScheduleGridArrangement<TItem>
      {...listProps}
      ref={ref}
      columns={columns}
      cardWidth={getCardWidth(width)}
      start={start}
      refreshControl={refreshControl}
      onReady={onReady}
      onScrollThreshold={onReady ? undefined : onScrollThreshold}
      handleLoadNext={onReady ? undefined : handleLoadNext}
    />
  );

  return <GridSwapView shownRef={shownRef} getColumns={getColumns} openItemKey={openItemKey} renderGrid={renderGrid} />;
};
