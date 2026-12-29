import React from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {PerformerActionsMenu} from '#src/Components/Menus/Performer/PerformerActionsMenu';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {AppIcons} from '#src/Enums/Icons';
import {useCanManageOwnPerformer} from '#src/Hooks/Performer/useCanManageOwnPerformer';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getOrganizerEditEventID} from '#src/Libraries/Performer/PerformerEvents';
import type {PerformerData} from '#src/Structs/ControllerStructs';

interface PerformerHeaderButtonsProps {
  /** Undefined until it loads. */
  performerData?: PerformerData;
  performerID: string;
  /** The event the performer was opened from, which editing then goes through. */
  eventID?: string;
}

/** The header of a performer's page: Edit on the user's own, and the actions menu. */
export const PerformerHeaderButtons = ({performerData, performerID, eventID}: PerformerHeaderButtonsProps) => {
  const openPath = useOpenPath();
  const {currentUserID} = useSession();
  const {preRegistrationMode} = usePreRegistration();
  const canManageOwnPerformer = useCanManageOwnPerformer();

  const isOwn = !!performerData && currentUserID === performerData.user?.userID;
  // Without the role, a host can edit only before the cruise, and only through one of their events.
  const editEventID = eventID ?? (isOwn && !canManageOwnPerformer ? getOrganizerEditEventID(performerData) : undefined);
  const canEdit = isOwn && (canManageOwnPerformer || (preRegistrationMode && !!editEventID));

  return (
    <View>
      <MaterialHeaderButtons>
        {canEdit && (
          <Item
            title={'Edit'}
            iconName={AppIcons.edit}
            onPress={() => openPath(AppPaths.performerEdit(performerID, {eventID: editEventID}))}
          />
        )}
        <PerformerActionsMenu performerData={performerData} performerID={performerID} />
      </MaterialHeaderButtons>
    </View>
  );
};
