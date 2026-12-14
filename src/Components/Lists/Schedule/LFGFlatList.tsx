import type {FlashListRef} from '@shopify/flash-list';
import React, {type ReactElement, useCallback} from 'react';
import type {RefreshControlProps} from 'react-native';

import {FezCard} from '#src/Components/Cards/Schedule/FezCard';
import {ScheduleFlatListBase} from '#src/Components/Lists/Schedule/ScheduleFlatListBase';
import {FezTypeHelpers} from '#src/Helpers/Enums/FezTypeHelpers';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useLFGStackNavigation} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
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
}: LFGFlatListProps) => {
  const navigation = useLFGStackNavigation();
  const openPath = useOpenPath();

  const renderItemDefault = useCallback(
    ({item}: {item: FezData}) => {
      return (
        <FezCard
          fez={item}
          showDay={showDayInCard}
          onPress={() => {
            if (FezTypeHelpers.isLFGType(item.fezType)) {
              openPath(AppPaths.lfg(item.fezID));
            } else if (FezTypeHelpers.isPrivateEventType(item.fezType)) {
              navigation.push(CommonStackComponents.personalEventScreen, {eventID: item.fezID});
            }
          }}
          enableReportOnly={enableReportOnly}
        />
      );
    },
    [navigation, openPath, enableReportOnly, showDayInCard],
  );

  const keyExtractor = useCallback((item: FezData) => item.fezID, []);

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
