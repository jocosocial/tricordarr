import React from 'react';
import {Divider, Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {EventDownloadMenuItem} from '#src/Components/Menus/Events/Items/EventDownloadMenuItem';
import {ManagePerformersMenuItem} from '#src/Components/Menus/Events/Items/ManagePerformersMenuItem';
import {NeedsPhotographerMenuItem} from '#src/Components/Menus/Events/Items/NeedsPhotographerMenuItem';
import {OpenInSchedMenuItem} from '#src/Components/Menus/Events/Items/OpenInSchedMenuItem';
import {PhotographingMenuItem} from '#src/Components/Menus/Events/Items/PhotographingMenuItem';
import {SetOrganizerMenuItem} from '#src/Components/Menus/Events/Items/SetOrganizerMenuItem';
import {ShareMenuItem} from '#src/Components/Menus/Items/ShareMenuItem';
import {PrivilegedMenuGroup} from '#src/Components/Menus/PrivilegedMenuGroup';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useRoles} from '#src/Context/Contexts/RoleContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {EventType} from '#src/Enums/EventType';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ShareContentType} from '#src/Libraries/Sharing';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {EventData} from '#src/Structs/ControllerStructs';

interface EventScreenActionsMenuProps {
  event: EventData;
}

/**
 * The three-dots menu of an event screen, with the actions for that event.
 */
export const EventScreenActionsMenu = (props: EventScreenActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const commonNavigation = useCommonStack();
  const openPath = useOpenPath();
  const {preRegistrationMode} = usePreRegistration();
  const {isLoggedIn} = useSession();
  const {hasPerformerSelfEditor, hasShutternaut, hasShutternautManager} = useRoles();
  const {hasTwitarrTeam} = usePrivilege();

  const handleHelp = () => {
    if (props.event.eventType === EventType.shadow) {
      commonNavigation.push(CommonStackComponents.eventHelpScreen, {mode: 'shadow'});
    } else {
      // Default to official help screen for official events, fallback to schedule help for any other types
      commonNavigation.push(CommonStackComponents.eventHelpScreen, {mode: 'official'});
    }
  };

  return (
    <AppMenu
      visible={visible}
      onDismiss={closeMenu}
      anchor={<Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />}>
      {isLoggedIn && props.event.forum && (
        <Menu.Item
          title={'Forum'}
          leadingIcon={AppIcons.forum}
          onPress={() => {
            closeMenu();
            if (props.event.forum) {
              openPath(AppPaths.forumThread(props.event.forum));
            }
          }}
        />
      )}
      <Menu.Item
        title={'Overlapping'}
        leadingIcon={AppIcons.calendarMultiple}
        onPress={() => {
          closeMenu();
          commonNavigation.push(CommonStackComponents.scheduleOverlapScreen, {eventID: props.event.eventID});
        }}
      />
      {isLoggedIn && (
        <Menu.Item
          title={'Photostream'}
          leadingIcon={AppIcons.photostream}
          onPress={() => {
            closeMenu();
            commonNavigation.push(CommonStackComponents.photostreamEventScreen, {
              eventID: props.event.eventID,
            });
          }}
        />
      )}
      <Divider bold={true} />
      <EventDownloadMenuItem closeMenu={closeMenu} event={props.event} />
      <OpenInSchedMenuItem closeMenu={closeMenu} eventUid={props.event.uid} />
      {props.event.eventType === EventType.shadow && (
        <SetOrganizerMenuItem
          eventID={props.event.eventID}
          closeMenu={closeMenu}
          disabled={!(preRegistrationMode || hasPerformerSelfEditor)}
        />
      )}
      <PrivilegedMenuGroup>
        {hasTwitarrTeam && <ManagePerformersMenuItem eventID={props.event.eventID} />}
        {hasShutternaut && <PhotographingMenuItem event={props.event} closeMenu={closeMenu} />}
        {hasShutternautManager && <NeedsPhotographerMenuItem event={props.event} closeMenu={closeMenu} />}
      </PrivilegedMenuGroup>
      <ShareMenuItem contentType={ShareContentType.event} contentID={props.event.eventID} closeMenu={closeMenu} />
      <Menu.Item title={'Help'} leadingIcon={AppIcons.help} onPress={handleHelp} />
    </AppMenu>
  );
};
