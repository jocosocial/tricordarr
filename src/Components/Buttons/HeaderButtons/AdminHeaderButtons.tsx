import React, {type ReactNode, useCallback} from 'react';
import {View} from 'react-native';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {AppIcons} from '#src/Enums/Icons';
import {useLatestRef} from '#src/Hooks/Util/useLatestRef';
import {
  CommonStackComponents,
  type CommonStackParamList,
  type HelpScreenComponents,
  useCommonStack,
} from '#src/Navigation/Stacks/Common/CommonStackComponents';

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
 * Defaults to Server Admin help. Optional `params` are passed through to the
 * help screen (for example `{mode: 'admin'}`). `renderExtraItems` supplies screen-specific
 * header `Item`s that sit to the left of Help.
 */
export const useAdminHeaderButtons = <T extends HelpScreenComponents>(
  helpScreen: T = CommonStackComponents.adminHelpScreen as T,
  params?: CommonStackParamList[T],
  renderExtraItems?: () => ReactNode,
) => {
  const navigation = useCommonStack();
  const paramsRef = useLatestRef(params);
  const renderExtraItemsRef = useLatestRef(renderExtraItems);

  return useCallback(
    () => (
      <AdminHeaderButtons
        onHelp={() =>
          (navigation.push as (name: HelpScreenComponents, p?: CommonStackParamList[T]) => void)(
            helpScreen,
            paramsRef.current,
          )
        }>
        {renderExtraItemsRef.current?.()}
      </AdminHeaderButtons>
    ),
    [helpScreen, navigation, paramsRef, renderExtraItemsRef],
  );
};
