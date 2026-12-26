import type {FlashListRef} from '@shopify/flash-list';
import React, {type ReactElement, useCallback} from 'react';
import {type RefreshControlProps, View} from 'react-native';

import {FezCard} from '#src/Components/Cards/Schedule/FezCard';
import {ScheduleFlatListBase} from '#src/Components/Lists/Schedule/ScheduleFlatListBase';
import {ScheduleGridList} from '#src/Components/Lists/Schedule/ScheduleGridList';
import {ScheduleItemHighlightView} from '#src/Components/Views/Schedule/ScheduleItemHighlightView';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {useOpenScheduleItemID} from '#src/Hooks/Events/useOpenScheduleItemID';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {FezData} from '#src/Structs/ControllerStructs';
import type {ScheduleFlatListSeparator} from '#src/Types';

interface LFGFlatListProps {
  items: FezData[];
  refreshControl?: React.ReactElement<RefreshControlProps>;
  listRef: React.RefObject<FlashListRef<FezData> | null>;
  separator?: ScheduleFlatListSeparator;
  /** When false, day separators omit the day of week. Use when viewing a single cruise day. */
  showDayInDividers?: boolean;
  listHeader?: ReactElement;
  listFooter?: ReactElement;
  initialScrollIndex?: number;
  onScrollThreshold?: (condition: boolean) => void;
  hasNextPage?: boolean;
  handleLoadPrevious?: () => void;
  handleLoadNext?: () => void;
  renderItem?: ({item}: {item: FezData}) => React.JSX.Element;
  enableReportOnly?: boolean;
  /** When false, card shows time only (e.g. "2:00 PM - 3:00 PM"), no "Wed Mar 5" day part. Default true. */
  showDayInCard?: boolean;
  overScroll?: boolean;
  /**
   * On a medium or expanded window, lay the list out as a grid of the same cards under their start times, using the
   * full width. Off, or on a compact window, it is the one column list.
   */
  tabletGrid?: boolean;
  /** The grid's own dividers, when its list is in start order though the single column list is not divided. */
  gridSeparator?: ScheduleFlatListSeparator;
}

/**
 * A list of LFGs grouped under day or time dividers.
 */
export const LFGFlatList = ({
  items,
  refreshControl,
  separator = 'day',
  showDayInDividers = true,
  listRef,
  onScrollThreshold,
  handleLoadNext,
  handleLoadPrevious,
  hasNextPage,
  renderItem,
  enableReportOnly,
  showDayInCard = true,
  listHeader,
  overScroll,
  tabletGrid = false,
  gridSeparator,
}: LFGFlatListProps) => {
  const openPath = useOpenPath();
  const openItemID = useOpenScheduleItemID();
  const {isTabletLayout} = useFormFactor();

  /**
   * The card for an LFG. The same in the list and the grid.
   */
  const renderCard = useCallback(
    (item: FezData) => (
      <FezCard
        fez={item}
        showDay={showDayInCard}
        onPress={() => {
          if (FezTypeHelpers.isLFGType(item.fezType)) {
            openPath(AppPaths.lfg(item.fezID));
          } else if (FezTypeHelpers.isPrivateEventType(item.fezType)) {
            openPath(AppPaths.personalEvent(item.fezID));
          }
        }}
        enableReportOnly={enableReportOnly}
      />
    ),
    [openPath, enableReportOnly, showDayInCard],
  );

  /**
   * The card, with a border when its LFG is the one open beside the list.
   */
  const renderMarkedCard = useCallback(
    (item: FezData) =>
      item.fezID.toLowerCase() === openItemID ? (
        <View>
          {renderCard(item)}
          <ScheduleItemHighlightView variant={'open'} />
        </View>
      ) : (
        renderCard(item)
      ),
    [openItemID, renderCard],
  );

  const renderItemDefault = useCallback(({item}: {item: FezData}) => renderMarkedCard(item), [renderMarkedCard]);

  const keyExtractor = useCallback((item: FezData) => item.fezID, []);

  if (tabletGrid && isTabletLayout) {
    return (
      <ScheduleGridList
        listRef={listRef}
        items={items}
        renderCard={renderMarkedCard}
        getItemKey={keyExtractor}
        openItemKey={openItemID}
        separator={gridSeparator ?? separator}
        showDayInDividers={showDayInDividers}
        listHeader={listHeader}
        refreshControl={refreshControl}
        onScrollThreshold={onScrollThreshold}
        handleLoadNext={handleLoadNext}
        hasNextPage={hasNextPage}
        overScroll={overScroll}
      />
    );
  }

  return (
    <ScheduleFlatListBase
      listRef={listRef}
      keyExtractor={keyExtractor}
      items={items}
      renderItem={renderItem || renderItemDefault}
      separator={separator}
      showDayInDividers={showDayInDividers}
      refreshControl={refreshControl}
      onScrollThreshold={onScrollThreshold}
      handleLoadNext={handleLoadNext}
      handleLoadPrevious={handleLoadPrevious}
      hasNextPage={hasNextPage}
      listHeader={listHeader}
      overScroll={overScroll}
      // This is used to prevent the list from getting out of whack when the first item
      // gets muted and sent to or near the bottom.
      // Apparently FlashList uses the first item for some internal anchoring.
      maintainVisibleContentPosition={{disabled: true}}
    />
  );
};
