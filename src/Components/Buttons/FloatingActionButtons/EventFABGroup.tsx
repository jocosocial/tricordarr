import * as React from 'react';

import {BaseFABGroup} from '#src/Components/Buttons/FloatingActionButtons/BaseFABGroup';
import {FabGroupAction} from '#src/Components/Buttons/FloatingActionButtons/FABGroupAction';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {EventType} from '#src/Enums/EventType';
import {AppIcons} from '#src/Enums/Icons';
import {useCanSetOrganizer} from '#src/Hooks/Events/useCanSetOrganizer';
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
  const {hasTwitarrTeam} = usePrivilege();
  const canSetOrganizer = useCanSetOrganizer();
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
  const managePerformersAction = FabGroupAction({
    icon: AppIcons.twitarrteam,
    label: 'Manage Performers',
    onPress: () => openPath(AppPaths.eventPerformersManage(eventID)),
    testID: 'eventManagePerformers-fab',
  });
  const setOrganizerAction = FabGroupAction({
    icon: AppIcons.performer,
    label: 'Set Organizer',
    onPress: () => openPath(AppPaths.eventAddPerformer(eventID)),
    disabled: !canSetOrganizer,
    testID: 'eventSetOrganizer-fab',
  });

  const actions = [
    ...(isLoggedIn && forum ? [forumAction] : []),
    overlappingAction,
    ...(isLoggedIn ? [photostreamAction] : []),
    ...(hasTwitarrTeam ? [managePerformersAction] : []),
    ...(event.eventType === EventType.shadow ? [setOrganizerAction] : []),
  ];

  return <BaseFABGroup actions={actions} openLabel={'Event'} icon={AppIcons.events} testID={'event-fab'} />;
};
