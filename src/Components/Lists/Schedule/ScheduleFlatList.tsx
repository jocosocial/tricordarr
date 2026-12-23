import type {FlashListRef} from '@shopify/flash-list';
import React, {type ReactElement, useCallback, useMemo} from 'react';
import {type RefreshControlProps, View} from 'react-native';

import {FezCard} from '#src/Components/Cards/Schedule/FezCard';
import {PendingScheduleItemCard} from '#src/Components/Cards/Schedule/PendingScheduleItemCard';
import {EventCardListItem} from '#src/Components/Lists/Items/Event/EventCardListItem';
import {PersonalEventCardListItem} from '#src/Components/Lists/Items/PersonalEvent/PersonalEventCardListItem';
import {ScheduleFlatListBase} from '#src/Components/Lists/Schedule/ScheduleFlatListBase';
import {ScheduleGridList} from '#src/Components/Lists/Schedule/ScheduleGridList';
import {ScheduleItemHighlightView} from '#src/Components/Views/Schedule/ScheduleItemHighlightView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import useDateTime from '#src/Libraries/DateTime';
import type {ScheduleListItem} from '#src/Libraries/Outbox/OutboxSchedule';
import {areScheduleMarkersShown, getScheduleItemMarker} from '#src/Libraries/Schedule';
import {getApparentNow} from '#src/Libraries/Time/ApparentNow';
import type {ScheduleFlatListSeparator} from '#src/Types';

interface ScheduleFlatListProps<TItem> {
  items: TItem[];
  refreshControl?: React.ReactElement<RefreshControlProps>;
  listRef: React.RefObject<FlashListRef<TItem> | null>;
  separator?: ScheduleFlatListSeparator;
  /** When false, time separators omit the day of week. Use when viewing a single cruise day. */
  showDayInDividers?: boolean;
  listHeader?: ReactElement;
  listFooter?: ReactElement;
  /** Content above the first time divider that scrolls and refreshes with the list. */
  headerContent?: ReactElement;
  initialScrollIndex?: number;
  setRefreshing?: (value: boolean) => void;
  onScrollThreshold?: (condition: boolean) => void;
  handleLoadNext?: () => void;
  hasNextPage?: boolean;
  /** ID of an event or fez whose card gets a highlight border. */
  highlightedItemId?: string;
  /**
   * On a medium or expanded window, lay the list out as a grid of compact cards under their start times, using the full
   * width. Off, or on a compact window, it is the one column list.
   */
  tabletGrid?: boolean;
  /** In the grid, fold the items that run most of the day into a strip above it. Off for a list of every day. */
  foldLongItems?: boolean;
}

/**
 * Get the ID of a schedule item, whichever kind it is.
 */
const getItemId = (item: ScheduleListItem) => {
  if ('outboxID' in item) {
    return `outbox-${item.outboxID}`;
  }
  return 'fezID' in item ? item.fezID : item.eventID;
};

export const ScheduleFlatList = <TItem extends ScheduleListItem>({
  items,
  refreshControl,
  separator = 'time',
  showDayInDividers = true,
  listRef,
  headerContent,
  setRefreshing,
  onScrollThreshold,
  handleLoadNext,
  hasNextPage,
  highlightedItemId,
  tabletGrid = false,
  foldLongItems = false,
}: ScheduleFlatListProps<TItem>): React.JSX.Element => {
  const openPath = useOpenPath();
  // Phones and compact windows keep the one column list, whatever the screen asks for.
  const {isTabletLayout} = useFormFactor();
  const {appConfig} = useConfig();
  const {startDate, endDate} = useCruise();
  const {zones} = useTimeZone();
  const {dayBoundaryHour} = useServerProfile();
  const minutelyUpdatingDate = useDateTime('minute');
  // The instant items are compared with: now during the sailing, and the same ship time of day on the matching day of
  // the sailing week otherwise. One value for the whole list, so every card agrees.
  const apparentNow = useMemo(
    () => getApparentNow({now: minutelyUpdatingDate, startDate, endDate, zones, dayBoundaryHour}).instant,
    [minutelyUpdatingDate, startDate, endDate, zones, dayBoundaryHour],
  );

  const markersShown = areScheduleMarkersShown(
    minutelyUpdatingDate,
    startDate,
    endDate,
    appConfig.enableDeveloperOptions || appConfig.schedule.showMarkersOutsideCruiseWeek,
  );

  /**
   * Render the card for a schedule item.
   */
  const renderCard = useCallback(
    (item: TItem, compact: boolean) => {
      const marker = markersShown ? getScheduleItemMarker(item, apparentNow) : undefined;
      if ('outboxID' in item) {
        // Not on the server yet. The Drafts & Pending screen is where it can be sent, changed or discarded.
        return (
          <PendingScheduleItemCard
            item={item}
            onPress={() => openPath(AppPaths.draftsSettings())}
            marker={marker}
            compact={compact}
          />
        );
      }
      if ('fezID' in item) {
        if (FezTypeHelpers.isLFGType(item.fezType)) {
          return (
            <FezCard fez={item} onPress={() => openPath(AppPaths.lfg(item.fezID))} marker={marker} compact={compact} />
          );
        } else {
          return (
            <PersonalEventCardListItem
              eventData={item}
              onPress={() => openPath(AppPaths.personalEvent(item.fezID))}
              marker={marker}
              compact={compact}
            />
          );
        }
      } else if ('eventID' in item) {
        return (
          <EventCardListItem
            eventData={item}
            onPress={() => openPath(AppPaths.event(item.eventID))}
            marker={marker}
            setRefreshing={setRefreshing}
            compact={compact}
          />
        );
      }
      return <></>;
    },
    [apparentNow, markersShown, openPath, setRefreshing],
  );

  // https://reactnative.dev/docs/optimizing-flatlist-configuration
  const renderItem = useCallback(
    ({item}: {item: TItem}) => {
      if (getItemId(item) !== highlightedItemId) {
        return renderCard(item, false);
      }
      return (
        <View>
          {renderCard(item, false)}
          <ScheduleItemHighlightView />
        </View>
      );
    },
    [renderCard, highlightedItemId],
  );

  const renderGridCard = useCallback(
    (item: TItem) => {
      if (getItemId(item) !== highlightedItemId) {
        return renderCard(item, true);
      }
      return (
        <View>
          {renderCard(item, true)}
          <ScheduleItemHighlightView />
        </View>
      );
    },
    [renderCard, highlightedItemId],
  );

  const gridExtraData = useMemo(
    () => [minutelyUpdatingDate, appConfig.schedule.timeZoneLabelMode],
    [minutelyUpdatingDate, appConfig.schedule.timeZoneLabelMode],
  );

  if (tabletGrid && isTabletLayout) {
    return (
      <ScheduleGridList
        listRef={listRef}
        items={items}
        renderCard={renderGridCard}
        getItemKey={getItemId}
        separator={separator}
        showDayInDividers={showDayInDividers}
        foldLongItems={foldLongItems}
        headerContent={headerContent}
        refreshControl={refreshControl}
        onScrollThreshold={onScrollThreshold}
        handleLoadNext={handleLoadNext}
        hasNextPage={hasNextPage}
        extraData={gridExtraData}
      />
    );
  }

  return (
    <ScheduleFlatListBase
      listRef={listRef}
      keyExtractor={getItemId}
      items={items}
      renderItem={renderItem}
      separator={separator}
      showDayInDividers={showDayInDividers}
      headerContent={headerContent}
      refreshControl={refreshControl}
      onScrollThreshold={onScrollThreshold}
      handleLoadNext={handleLoadNext}
      hasNextPage={hasNextPage}
      extraData={[minutelyUpdatingDate, appConfig.schedule.timeZoneLabelMode]}
    />
  );
};
