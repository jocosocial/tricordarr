import React, {useCallback} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface AdminHeaderButtonsProps {
  onHelp: () => void;
}

/**
 * Shared admin-screen header actions. Help is rightmost.
 */
export const AdminHeaderButtons = ({onHelp}: AdminHeaderButtonsProps) => {
  return (
    <View>
      <MaterialHeaderButtons>
        <Item title={'Help'} iconName={AppIcons.help} onPress={onHelp} />
      </MaterialHeaderButtons>
    </View>
  );
};

/**
 * Returns a `getNavButtons` callback that renders Help in the header.
 * Defaults to Server Admin help. `helpPath` is the help screen's path (`AppPaths`), with any params it takes (for example
 * `AppPaths.eventFeedbackHelp({mode: 'admin'})`).
 */
export const useAdminHeaderButtons = (helpPath: string = AppPaths.adminHelp()) => {
  const openPath = useOpenPath();

  return useCallback(() => <AdminHeaderButtons onHelp={() => openPath(helpPath)} />, [helpPath, openPath]);
};
