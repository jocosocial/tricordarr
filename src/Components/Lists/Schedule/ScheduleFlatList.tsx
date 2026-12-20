import type {FlashListRef} from '@shopify/flash-list';
import React, {type ReactElement, useCallback, useMemo} from 'react';
import {type RefreshControlProps, View} from 'react-native';

import {FezCard} from '#src/Components/Cards/Schedule/FezCard';
import {PendingScheduleItemCard} from '#src/Components/Cards/Schedule/PendingScheduleItemCard';
import {EventCardListItem} from '#src/Components/Lists/Items/Event/EventCardListItem';
import {PersonalEventCardListItem} from '#src/Components/Lists/Items/PersonalEvent/PersonalEventCardListItem';
import {ScheduleFlatListBase} from '#src/Components/Lists/Schedule/ScheduleFlatListBase';
import {ScheduleItemHighlightView} from '#src/Components/Views/Schedule/ScheduleItemHighlightView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import useDateTime from '#src/Libraries/DateTime';
import type {ScheduleListItem} from '#src/Libraries/Outbox/OutboxSchedule';
import {getScheduleItemMarker} from '#src/Libraries/Schedule';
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
}: ScheduleFlatListProps<TItem>): React.JSX.Element => {
  const openPath = useOpenPath();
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

  /**
   * Render the card for a schedule item.
   */
  const renderCard = useCallback(
    (item: TItem) => {
      const marker = getScheduleItemMarker(
        item,
        apparentNow,
        minutelyUpdatingDate,
        startDate,
        endDate,
        appConfig.enableDeveloperOptions || appConfig.schedule.showMarkersOutsideCruiseWeek,
      );
      if ('outboxID' in item) {
        // Not on the server yet. The Drafts & Pending screen is where it can be sent, changed or discarded.
        return (
          <PendingScheduleItemCard item={item} onPress={() => openPath(AppPaths.draftsSettings())} marker={marker} />
        );
      }
      if ('fezID' in item) {
        if (FezTypeHelpers.isLFGType(item.fezType)) {
          return <FezCard fez={item} onPress={() => openPath(AppPaths.lfg(item.fezID))} marker={marker} />;
        } else {
          return (
            <PersonalEventCardListItem
              eventData={item}
              onPress={() => openPath(AppPaths.personalEvent(item.fezID))}
              marker={marker}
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
          />
        );
      }
      return <></>;
    },
    [
      apparentNow,
      minutelyUpdatingDate,
      startDate,
      endDate,
      appConfig.enableDeveloperOptions,
      appConfig.schedule.showMarkersOutsideCruiseWeek,
      openPath,
      setRefreshing,
    ],
  );

  // https://reactnative.dev/docs/optimizing-flatlist-configuration
  const renderItem = useCallback(
    ({item}: {item: TItem}) => {
      if (getItemId(item) !== highlightedItemId) {
        return renderCard(item);
      }
      return (
        <View>
          {renderCard(item)}
          <ScheduleItemHighlightView />
        </View>
      );
    },
    [renderCard, highlightedItemId],
  );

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
