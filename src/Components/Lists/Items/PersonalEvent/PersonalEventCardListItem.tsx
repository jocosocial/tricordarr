import React, {type Dispatch, memo, type SetStateAction} from 'react';

import {FezCard} from '#src/Components/Cards/Schedule/FezCard';
import {PersonalEventCardActionsMenu} from '#src/Components/Menus/PersonalEvents/PersonalEventCardActionsMenu';
import {useUserNotificationData} from '#src/Context/Contexts/UserNotificationDataContext';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import type {FezData} from '#src/Structs/ControllerStructs';
import type {ScheduleCardMarkerType} from '#src/Types';

interface PersonalEventCardListItemProps {
  eventData: FezData;
  onPress?: () => void;
  marker?: ScheduleCardMarkerType;
  setRefreshing?: Dispatch<SetStateAction<boolean>>;
  /** The small grid card instead of the list card. */
  compact?: boolean;
}

const PersonalEventCardListItemInternal = (props: PersonalEventCardListItemProps) => {
  const {data: notificationData} = useUserNotificationDataQuery();
  const {isAddedTo} = useUserNotificationData();
  const addedTo = isAddedTo(notificationData, props.eventData);
  const anchorContent = (
    <FezCard
      fez={props.eventData}
      onPress={props.onPress}
      marker={props.marker}
      addedTo={addedTo}
      compact={props.compact}
    />
  );

  return (
    <PersonalEventCardActionsMenu
      eventData={props.eventData}
      setRefreshing={props.setRefreshing}
      anchor={anchorContent}
    />
  );
};

export const PersonalEventCardListItem = memo(PersonalEventCardListItemInternal);
