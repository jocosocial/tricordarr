import React from 'react';
import {Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {ShareMenuItem} from '#src/Components/Menus/Items/ShareMenuItem';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {AppIcons} from '#src/Enums/Icons';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {ShareContentType} from '#src/Libraries/Sharing';
import {joinUrl} from '#src/Libraries/UrlParser';

export const FaqScreenActionsMenu = () => {
  const {visible, openMenu, closeMenu} = useMenu();
  const {serverUrl} = useSwiftarrQueryClient();
  const openPath = useOpenPath();

  const menuAnchor = <Item title={'FAQ Menu'} iconName={AppIcons.menu} onPress={openMenu} />;
  const faqUrl = joinUrl(serverUrl, 'public/faq.md');

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
      <ShareMenuItem contentType={ShareContentType.siteUI} contentID={faqUrl} closeMenu={closeMenu} />
      <Menu.Item
        title={'Help'}
        leadingIcon={AppIcons.help}
        onPress={() => {
          closeMenu();
          openPath(AppPaths.cruiseHelp());
        }}
      />
    </AppMenu>
  );
};
