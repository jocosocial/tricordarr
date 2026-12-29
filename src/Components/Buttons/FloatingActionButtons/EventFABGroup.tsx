import * as React from 'react';

import {BaseFABGroup} from '#src/Components/Buttons/FloatingActionButtons/BaseFABGroup';
import {FabGroupAction} from '#src/Components/Buttons/FloatingActionButtons/FABGroupAction';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {EventData} from '#src/Structs/ControllerStructs';

interface EventFABGroupProps {
  event: EventData;
}

/** Expanding FAB on the event screen for the screens that go with the event. */
export const EventFABGroup = ({event}: EventFABGroupProps) => {
  const openPath = useOpenPath();
  const {isLoggedIn} = useSession();
  const {eventID, forum} = event;

  const forumAction = FabGroupAction({
    icon: AppIcons.forum,
    label: 'Forum',
    onPress: () => forum && openPath(AppPaths.forumThread(forum)),
    testID: 'eventForum-fab',
  });
  const overlappingAction = FabGroupAction({
    icon: AppIcons.calendarMultiple,
    label: 'Overlapping',
    onPress: () => openPath(AppPaths.scheduleOverlap({eventID})),
    testID: 'eventOverlapping-fab',
  });
  const photostreamAction = FabGroupAction({
    icon: AppIcons.photostream,
    label: 'Photostream',
    onPress: () => openPath(AppPaths.photostreamEvent(eventID)),
    testID: 'eventPhotostream-fab',
  });

  const actions = [
    ...(isLoggedIn && forum ? [forumAction] : []),
    overlappingAction,
    ...(isLoggedIn ? [photostreamAction] : []),
  ];

  return <BaseFABGroup actions={actions} openLabel={'Event'} icon={AppIcons.events} testID={'event-fab'} />;
};
