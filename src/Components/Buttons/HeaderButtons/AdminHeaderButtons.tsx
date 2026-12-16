import React, {type ReactNode, useCallback} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {useLatestRef} from '#src/Hooks/Util/useLatestRef';
import {AppPaths} from '#src/Libraries/AppPaths';

interface AdminHeaderButtonsProps {
  onHelp: () => void;
  /** Screen-specific header `Item`s, shown to the left of Help. */
  children?: ReactNode;
}

/**
 * Shared admin-screen header actions. Help is rightmost, with any screen-specific items to its left.
 */
export const AdminHeaderButtons = ({onHelp, children}: AdminHeaderButtonsProps) => {
  return (
    <View>
      <MaterialHeaderButtons>
        {children}
        <Item title={'Help'} iconName={AppIcons.help} onPress={onHelp} />
      </MaterialHeaderButtons>
    </View>
  );
};

/**
 * Returns a `getNavButtons` callback that renders Help in the header.
 * Defaults to Server Admin help. `helpPath` is the help screen's path (`AppPaths`), with any params it takes (for example
 * `AppPaths.eventFeedbackHelp({mode: 'admin'})`). `renderExtraItems` supplies screen-specific header `Item`s that sit
 * to the left of Help.
 */
export const useAdminHeaderButtons = (helpPath: string = AppPaths.adminHelp(), renderExtraItems?: () => ReactNode) => {
  const openPath = useOpenPath();
  const renderExtraItemsRef = useLatestRef(renderExtraItems);

  return useCallback(
    () => <AdminHeaderButtons onHelp={() => openPath(helpPath)}>{renderExtraItemsRef.current?.()}</AdminHeaderButtons>,
    [helpPath, openPath, renderExtraItemsRef],
  );
};
