import React from 'react';
import {Divider, Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {ShareMenuItem} from '#src/Components/Menus/Items/ShareMenuItem';
import {PrivilegedMenuGroup} from '#src/Components/Menus/PrivilegedMenuGroup';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {FezType} from '#src/Enums/FezType';
import {AppIcons} from '#src/Enums/Icons';
import {ReportContentType} from '#src/Enums/ReportContentType';
import {useFezAlert} from '#src/Hooks/Fez/useFezAlert';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useModerationCacheReducer} from '#src/Hooks/Moderation/useModerationCacheReducer';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {pushModerateResource} from '#src/Libraries/ModerationNavigation';
import {ShareContentType} from '#src/Libraries/Sharing';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useScheduleStackNavigation} from '#src/Navigation/Stacks/Schedule/ScheduleStackComponents';
import type {FezData} from '#src/Structs/ControllerStructs';

interface PersonalEventScreenActionsMenuProps {
  event: FezData;
}

export const PersonalEventScreenActionsMenu = (props: PersonalEventScreenActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const {currentUserID} = useSession();
  const navigation = useScheduleStackNavigation();
  const openPath = useOpenPath();
  const commonNavigation = useCommonStack();
  const {primeReportPreview} = useModerationCacheReducer();
  const {hasModerator} = usePrivilege();
  const {confirmCancel, confirmDelete} = useFezAlert(props.event);
  const {preRegistrationMode} = usePreRegistration();

  return (
    <AppMenu
      visible={visible}
      onDismiss={closeMenu}
      anchor={<Item title={'Actions'} iconName={AppIcons.menu} onPress={openMenu} />}>
      <Menu.Item
        title={'Overlapping'}
        leadingIcon={AppIcons.calendarMultiple}
        onPress={() => {
          closeMenu();
          openPath(AppPaths.scheduleOverlap({fezID: props.event.fezID}));
        }}
      />
      <Divider bold={true} />
      {props.event.owner.userID === currentUserID && (
        <>
          {props.event.fezType === FezType.personalEvent ? (
            <Menu.Item
              leadingIcon={AppIcons.delete}
              title={'Delete'}
              onPress={() => {
                closeMenu();
                confirmDelete();
              }}
            />
          ) : (
            <Menu.Item
              leadingIcon={AppIcons.cancel}
              title={'Cancel'}
              onPress={() => {
                closeMenu();
                confirmCancel();
              }}
              disabled={props.event.cancelled}
            />
          )}
        </>
      )}
      {/* Reporting isn't available to pre-registration users. */}
      {!preRegistrationMode && (
        <Menu.Item
          leadingIcon={AppIcons.report}
          title={'Report'}
          onPress={() => {
            closeMenu();
            primeReportPreview(ReportContentType.fez, props.event.fezID, {kind: 'fez', data: props.event});
            navigation.push(CommonStackComponents.reportScreen, {
              contentType: ReportContentType.fez,
              contentID: props.event.fezID,
            });
          }}
        />
      )}
      <PrivilegedMenuGroup>
        {hasModerator && (
          <Menu.Item
            leadingIcon={AppIcons.moderator}
            title={'Moderate'}
            onPress={() => {
              closeMenu();
              pushModerateResource(commonNavigation, 'personalevent', props.event.fezID);
            }}
          />
        )}
      </PrivilegedMenuGroup>
      <ShareMenuItem contentType={ShareContentType.privateEvent} contentID={props.event.fezID} closeMenu={closeMenu} />
      <Menu.Item
        leadingIcon={AppIcons.help}
        title={'Help'}
        onPress={() => {
          closeMenu();
          openPath(AppPaths.personalEventHelp());
        }}
      />
    </AppMenu>
  );
};
