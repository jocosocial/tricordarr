import React, {useCallback} from 'react';
import {Menu} from 'react-native-paper';

import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface SetOrganizerMenuItemProps {
  closeMenu: () => void;
  eventID: string;
  disabled?: boolean;
}

/**
 * Opens the add-performer screen for a shadow event. Must render inside a MenuContextBridge.
 */
export const SetOrganizerMenuItem = ({closeMenu, eventID, disabled}: SetOrganizerMenuItemProps) => {
  const {snackbarTry} = useSnackbar();
  const openPath = useOpenPath();

  const handlePress = useCallback(() => {
    closeMenu();
    openPath(AppPaths.eventAddPerformer(String(eventID)));
  }, [closeMenu, eventID, openPath]);

  return (
    <Menu.Item
      title={'Set Organizer'}
      leadingIcon={AppIcons.performer}
      onPress={snackbarTry(handlePress)}
      disabled={disabled}
    />
  );
};
