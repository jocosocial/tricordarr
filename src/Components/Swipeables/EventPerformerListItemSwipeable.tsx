import React, {type PropsWithChildren} from 'react';

import {ManagedRowSwipeable} from '#src/Components/Swipeables/ManagedRowSwipeable';
import {AppIcons} from '#src/Enums/Icons';
import {alertUnlinkPerformer} from '#src/Libraries/Alerts/PerformerAlerts';
import {usePerformerEventUnlinkMutation} from '#src/Queries/Performer/PerformerMutations';
import type {PerformerHeaderData} from '#src/Structs/ControllerStructs';

interface EventPerformerListItemSwipeableProps extends PropsWithChildren {
  performer: PerformerHeaderData;
  eventID: string;
}

/**
 * TwitarrTeam swipe-to-unlink for a performer linked to an event.
 */
export const EventPerformerListItemSwipeable = ({
  performer,
  eventID,
  children,
}: EventPerformerListItemSwipeableProps) => {
  const unlinkMutation = usePerformerEventUnlinkMutation();
  const performerID = performer.id;

  return (
    <ManagedRowSwipeable
      removeAction={
        performerID
          ? {
              text: 'Unlink',
              iconName: AppIcons.performerUnlink,
              testID: 'eventPerformerUnlink-button',
              onPress: () => alertUnlinkPerformer(performer.name, () => unlinkMutation.mutate({performerID, eventID})),
              pending: unlinkMutation.isPending,
            }
          : undefined
      }>
      {children}
    </ManagedRowSwipeable>
  );
};
