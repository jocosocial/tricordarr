import {FlashList, type FlashListRef} from '@shopify/flash-list';
import React, {type ReactElement, useCallback} from 'react';
import {type NativeScrollEvent, type NativeSyntheticEvent, type RefreshControlProps, View} from 'react-native';

import {SpaceDivider} from '#src/Components/Lists/Dividers/SpaceDivider';
import {TimeDivider} from '#src/Components/Lists/Dividers/TimeDivider';
import {LoadingNextFooter} from '#src/Components/Lists/Footers/LoadingNextFooter';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useScreenBottomInset} from '#src/Context/Contexts/ScreenBottomInsetContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {getDayMarker, getTimeMarker} from '#src/Libraries/DateTime';
import type {ScheduleListItem} from '#src/Libraries/Outbox/OutboxSchedule';
import {getScheduleListTimeSeparatorID} from '#src/Libraries/Schedule';
import type {MaintainVisibleContentPosition} from '#src/Types/Lists';

interface ScheduleFlatListBaseProps<TItem> {
  items: TItem[];
  separator?: 'day' | 'time' | 'none';
  /** When false, time separators omit the day of week (e.g. "Monday"). Use when viewing a single day. */
  showDayInDividers?: boolean;
  listHeader?: ReactElement;
  listFooter?: ReactElement;
  /** Content above the default header's first divider. Ignored when listHeader replaces that header. */
  headerContent?: ReactElement;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  initialScrollIndex?: number;
  listRef?: React.RefObject<FlashListRef<TItem> | null>;
  renderItem: ({item}: {item: TItem}) => ReactElement;
  keyExtractor: (item: TItem) => string;
  onScrollThreshold?: (condition: boolean) => void;
  handleLoadNext?: () => void;
  handleLoadPrevious?: () => void;
  hasNextPage?: boolean;
  extraData?: any;
  overScroll?: boolean;
  maintainVisibleContentPosition?: MaintainVisibleContentPosition;
}

export const ScheduleFlatListBase = <TItem extends ScheduleListItem>({
  items,
  separator,
  showDayInDividers = true,
  refreshControl,
  listHeader,
  listFooter,
  headerContent,
  initialScrollIndex,
  listRef,
  renderItem,
  keyExtractor,
  onScrollThreshold,
  handleLoadNext,
  hasNextPage,
  extraData,
  overScroll,
  maintainVisibleContentPosition,
}: ScheduleFlatListBaseProps<TItem>) => {
  const {commonStyles, styleDefaults} = useStyles();
  const {appConfig} = useConfig();
  const timeZoneLabelMode = appConfig.schedule.timeZoneLabelMode;

  const bottomInset = useScreenBottomInset();
  const contentStyle = {
    ...commonStyles.paddingHorizontalSmall,
    paddingBottom: bottomInset,
  };

  /**
   * Default header: any headerContent, then a divider labeled for the first item.
   */
  const renderListHeader = useCallback(() => {
    const getDivider = () => {
      if (!items[0]) {
        return <TimeDivider label={'No items to display'} />;
      }
      if (separator === 'none') {
        return <></>;
      }
      const firstItem = items[0];
      if (!firstItem.startTime || !firstItem.timeZoneID) {
        return <SpaceDivider />;
      }

      let label: string | undefined = getTimeMarker(
        firstItem.startTime,
        firstItem.timeZoneID,
        showDayInDividers,
        timeZoneLabelMode,
      );
      if (separator === 'day') {
        label = getDayMarker(firstItem.startTime, firstItem.timeZoneID, showDayInDividers);
      }
      return <TimeDivider label={label} />;
    };
    return (
      <>
        {headerContent}
        {getDivider()}
      </>
    );
  }, [items, separator, showDayInDividers, timeZoneLabelMode, headerContent]);

  const renderListFooter = useCallback(() => {
    let footer: ReactElement = <></>;
    if (!(separator === 'none' || items.length <= 1)) {
      if (hasNextPage) {
        footer = <LoadingNextFooter />;
      } else {
        footer = <TimeDivider />;
      }
    }
    const overScrollSpacer = overScroll ? <View style={{height: styleDefaults.overScrollHeight}} /> : null;
    return (
      <>
        {footer}
        {overScrollSpacer}
      </>
    );
  }, [hasNextPage, items.length, separator, overScroll, styleDefaults.overScrollHeight]);

  const renderSeparatorTime = ({leadingItem}: {leadingItem: TItem}) => {
    const leadingIndex = items.indexOf(leadingItem);
    if (leadingIndex === undefined) {
      return <TimeDivider label={'Leading Unknown?'} />;
    }
    const trailingIndex = leadingIndex + 1;
    const trailingItem = items[trailingIndex];
    if (!leadingItem.startTime || !trailingItem.startTime || !trailingItem.timeZoneID) {
      return <SpaceDivider />;
    }
    const leadingDate = new Date(leadingItem.startTime);
    const trailingDate = new Date(trailingItem.startTime);
    const leadingTimeMarker = getScheduleListTimeSeparatorID(leadingDate);
    const trailingTimeMarker = getScheduleListTimeSeparatorID(trailingDate);
    if (leadingTimeMarker === trailingTimeMarker) {
      return <SpaceDivider />;
    }
    return (
      <TimeDivider
        label={getTimeMarker(trailingItem.startTime, trailingItem.timeZoneID, showDayInDividers, timeZoneLabelMode)}
      />
    );
  };

  // FlashList skips separator when paginating.
  // https://github.com/Shopify/flash-list/issues/633
  const renderSeparatorDay = ({leadingItem}: {leadingItem: TItem}) => {
    const leadingIndex = items.indexOf(leadingItem);
    if (leadingIndex === undefined) {
      return <TimeDivider label={'Leading Unknown?'} />;
    }
    const trailingIndex = leadingIndex + 1;
    const trailingItem = items[trailingIndex];
    if (!leadingItem.startTime || !trailingItem.startTime || !trailingItem.timeZoneID) {
      return <SpaceDivider />;
    }
    // The timeZoneIDs are required to accurately calculate the marker.
    if (!leadingItem.timeZoneID || !trailingItem.timeZoneID) {
      return <SpaceDivider />;
    }
    const leadingTimeMarker = getDayMarker(leadingItem.startTime, leadingItem.timeZoneID, showDayInDividers);
    const trailingTimeMarker = getDayMarker(trailingItem.startTime, trailingItem.timeZoneID, showDayInDividers);
    if (leadingTimeMarker === trailingTimeMarker) {
      return <SpaceDivider />;
    }
    return <TimeDivider label={getDayMarker(trailingItem.startTime, trailingItem.timeZoneID, showDayInDividers)} />;
  };

  const renderSeparatorNone = () => <SpaceDivider />;

  let ItemSeparatorComponent = renderSeparatorTime;
  switch (separator) {
    case 'day':
      ItemSeparatorComponent = renderSeparatorDay;
      break;
    case 'none':
      ItemSeparatorComponent = renderSeparatorNone;
  }

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (onScrollThreshold) {
      onScrollThreshold(event.nativeEvent.contentOffset.y > styleDefaults.listScrollThreshold);
    }
  };

  return (
    <FlashList
      refreshControl={refreshControl}
      ItemSeparatorComponent={ItemSeparatorComponent}
      data={items}
      renderItem={renderItem}
      ListHeaderComponent={listHeader || renderListHeader}
      ListFooterComponent={listFooter || renderListFooter}
      ref={listRef}
      keyExtractor={keyExtractor}
      initialScrollIndex={initialScrollIndex}
      contentContainerStyle={contentStyle}
      onScroll={handleScroll}
      onEndReached={handleLoadNext}
      extraData={extraData}
      maintainVisibleContentPosition={maintainVisibleContentPosition}
      scrollsToTop={false}
    />
  );
};
