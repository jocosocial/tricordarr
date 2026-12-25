import {FlashList, type FlashListRef} from '@shopify/flash-list';
import React, {
  type ReactElement,
  type ReactNode,
  type Ref,
  type RefObject,
  useCallback,
  useEffect,
  useImperativeHandle,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type RefreshControlProps,
  StyleSheet,
  View,
} from 'react-native';

import {TimeDivider} from '#src/Components/Lists/Dividers/TimeDivider';
import {LoadingNextFooter} from '#src/Components/Lists/Footers/LoadingNextFooter';
import {ScheduleGridRowView} from '#src/Components/Lists/Schedule/ScheduleGridRowView';
import {useScreenBottomInset} from '#src/Context/Contexts/ScreenBottomInsetContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {TimeZoneLabelMode} from '#src/Enums/TimeZoneLabelMode';
import {getDayMarker, getTimeMarker} from '#src/Libraries/DateTime';
import type {ScheduleListItem} from '#src/Libraries/Outbox/OutboxSchedule';
import {getScheduleListTimeSeparatorID} from '#src/Libraries/Schedule';
import {
  buildGridRows,
  findGridAnchorItem,
  findRowForItemIndex,
  getGridColumnCount,
  type GridRow,
} from '#src/Libraries/ScheduleGridRows';
import {useHoldPane, useListPaneWidth} from '#src/Navigation/Split/Panes';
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
  /** How the start times divide the list: by time, by day, or not at all. */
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

/** Where a list starts: the item to show, and how far its row is from the top of the list. */
interface GridStart {
  itemIndex: number;
  top: number;
}

/** What the list needs of one arrangement: the parent's scrolls, and where the reader is in it. */
interface GridArrangementHandle extends ScheduleScrollHandle {
  /** The item to keep in place, and where its row is on the screen now. */
  getPlace: (isOpen: (key: string) => boolean) => GridStart | undefined;
}

interface GridArrangementProps<TItem> extends Omit<ScheduleGridListProps<TItem>, 'listRef' | 'openItemKey'> {
  ref: Ref<GridArrangementHandle>;
  columns: number;
  /** Where to start, instead of at the top. Read once. */
  start?: GridStart;
  /** Called when the rows are drawn and in place. */
  onReady?: () => void;
}

/**
 * The list with a fixed number of columns. Its rows are the list's items, built by `buildGridRows`. FlashList's own
 * `numColumns` is not used: it drops separators.
 */
const GridArrangement = <TItem extends ScheduleListItem>({
  ref,
  columns,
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
}: GridArrangementProps<TItem>) => {
  const {styleDefaults} = useStyles();
  const bottomInset = useScreenBottomInset();
  const flashRef = useRef<FlashListRef<GridRow<TItem>>>(null);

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
        ? (getDayMarker(item.startTime, item.timeZoneID, showDayInDividers) ?? 'unknown')
        : getScheduleListTimeSeparatorID(item.startTime, item.timeZoneID);
    },
    [separator, showDayInDividers],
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
        return {itemIndex, top: layout.y + list.getFirstItemOffset() - list.getAbsoluteLastScrollOffset()};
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
        ? (getDayMarker(item.startTime, item.timeZoneID, showDayInDividers) ?? '')
        : // Every card says its time zone, and the column is too narrow to say it again.
          getTimeMarker(item.startTime, item.timeZoneID, showDayInDividers, TimeZoneLabelMode.hidden);
    },
    [separator, showDayInDividers],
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
 * The schedule and LFG lists on a tablet: the phone's cards several to a row, under the start time they share. The number of
 * columns follows the width the list really has (a side pane takes some of it).
 *
 * **A new number of columns never shows as a jump or a blank.** Rearranging a list on screen takes several frames, with rows
 * resized and moved on the way. So the new arrangement is laid out unseen, scrolled so that the card just opened or closed
 * is exactly where it was (or else the first one on screen), and then takes the old one's place in one frame. Until then
 * the old one stays as it was, at its old width, and so does the side pane if it is closing.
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
  const {commonStyles} = useStyles();
  const [measuredWidth, setMeasuredWidth] = useState<number | undefined>(undefined);
  // A pane's width is known in the render that opens or closes the pane beside it, before it can be measured.
  const width = useListPaneWidth() ?? measuredWidth;
  const columns = width === undefined ? undefined : getGridColumnCount(width);

  // The arrangement on screen, with the last width it had.
  const [shown, setShown] = useState<{columns: number; width: number} | undefined>(undefined);
  if (columns !== undefined && width !== undefined) {
    if (!shown || (shown.columns === columns && shown.width !== width)) {
      setShown({columns, width});
    }
  }
  // The arrangement being prepared, if the columns have changed.
  const [next, setNext] = useState<{columns: number; start?: GridStart} | undefined>(undefined);
  const isChanging = shown !== undefined && columns !== undefined && shown.columns !== columns;

  // The card last open beside the list. It outlives the pane, because closing the pane is what changes the columns.
  const lastOpenKey = useRef(openItemKey);
  useLayoutEffect(() => {
    lastOpenKey.current = openItemKey ?? lastOpenKey.current;
  }, [openItemKey]);

  const shownRef = useRef<GridArrangementHandle>(null);
  useLayoutEffect(() => {
    setNext(
      isChanging && columns !== undefined
        ? {columns, start: shownRef.current?.getPlace(key => key.toLowerCase() === lastOpenKey.current)}
        : undefined,
    );
  }, [isChanging, columns]);

  // A closing side pane stays until the new arrangement is ready, and goes in the same frame.
  const holdPane = useHoldPane();
  const releasePane = useRef<(() => void) | undefined>(undefined);
  useLayoutEffect(() => {
    if (!isChanging) {
      return;
    }
    const release = holdPane?.();
    releasePane.current = release;
    return release;
  }, [isChanging, holdPane]);

  const handleReady = useCallback(() => {
    if (next && width !== undefined && next.columns === columns) {
      setShown({columns: next.columns, width});
      releasePane.current?.();
    }
  }, [next, columns, width]);

  useImperativeHandle(
    listRef,
    () => ({
      scrollToOffset: params => shownRef.current?.scrollToOffset(params),
      scrollToIndex: params => shownRef.current?.scrollToIndex(params),
    }),
    [],
  );

  const handleLayout = useCallback((event: LayoutChangeEvent) => {
    setMeasuredWidth(event.nativeEvent.layout.width);
  }, []);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {...commonStyles.flex, overflow: 'hidden'},
        shown: {position: 'absolute', top: 0, bottom: 0, left: 0, width: shown?.width},
        next: {position: 'absolute', top: 0, bottom: 0, left: 0, width, opacity: 0},
      }),
    [commonStyles.flex, shown?.width, width],
  );

  // Both are children of one parent with the columns as their key, so the one being prepared stays mounted when it becomes
  // the one shown.
  const arrangements = [];
  if (shown && measuredWidth !== undefined) {
    arrangements.push(
      <View key={shown.columns} style={styles.shown}>
        <GridArrangement<TItem>
          {...listProps}
          ref={shownRef}
          columns={shown.columns}
          refreshControl={refreshControl}
          onScrollThreshold={onScrollThreshold}
          handleLoadNext={handleLoadNext}
        />
      </View>,
    );
    if (isChanging && next && next.columns === columns) {
      arrangements.push(
        <View key={next.columns} style={styles.next} pointerEvents={'none'}>
          <GridArrangement<TItem>
            {...listProps}
            ref={null}
            columns={next.columns}
            start={next.start}
            refreshControl={refreshControl}
            onReady={handleReady}
          />
        </View>,
      );
    }
  }

  return (
    <View style={styles.container} onLayout={handleLayout}>
      {arrangements}
    </View>
  );
};
