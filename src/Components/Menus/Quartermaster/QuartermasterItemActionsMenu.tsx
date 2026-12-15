import React from 'react';
import {Menu} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {AppMenu} from '#src/Components/Menus/AppMenu';
import {ModerateMenuItem} from '#src/Components/Menus/Items/ModerateMenuItem';
import {ShareMenuItem} from '#src/Components/Menus/Items/ShareMenuItem';
import {PrivilegedMenuGroup} from '#src/Components/Menus/PrivilegedMenuGroup';
import {AppIcons} from '#src/Enums/Icons';
import {ReportContentType} from '#src/Enums/ReportContentType';
import {useMenu} from '#src/Hooks/Menu/useMenu';
import {useModerationCacheReducer} from '#src/Hooks/Moderation/useModerationCacheReducer';
import {useQuartermasterDelete} from '#src/Hooks/Quartermaster/useQuartermasterDelete';
import {useQuartermasterViewer} from '#src/Hooks/Quartermaster/useQuartermasterViewer';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {canModifyQuartermasterItem, isOwnQuartermasterItem} from '#src/Libraries/Quartermaster/QuartermasterAccess';
import {ShareContentType} from '#src/Libraries/Sharing';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {QuartermasterData} from '#src/Structs/ControllerStructs';

interface QuartermasterItemActionsMenuProps {
  item: QuartermasterData;
}

/**
 * Three-dots menu on the Quartermastarr item screen: Share, Edit and Delete (your own item only;
 * moderators use the moderation screen), Report (not your own item), Moderate (moderators), and Help.
 */
export const QuartermasterItemActionsMenu = ({item}: QuartermasterItemActionsMenuProps) => {
  const {visible, openMenu, closeMenu} = useMenu();
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {primeReportPreview} = useModerationCacheReducer();
  const viewer = useQuartermasterViewer();
  const {confirmAndDelete, isPending: isDeleting} = useQuartermasterDelete();

  const isOwn = isOwnQuartermasterItem(item, viewer);
  // Moderators edit and delete other people's items from the moderation screen instead.
  const canModify = isOwn && canModifyQuartermasterItem(item, viewer);

  const handleEdit = () => {
    openPath(AppPaths.quartermasterEdit(item.itemID));
  };

  const handleReport = () => {
    primeReportPreview(ReportContentType.quartermasterItem, item.itemID, {kind: 'quartermaster', data: item});
    navigation.push(CommonStackComponents.reportScreen, {
      contentType: ReportContentType.quartermasterItem,
      contentID: item.itemID,
    });
  };

  /**
   * Confirms and deletes. The screen is dismissed only after the server agrees; the menu closes
   * whether or not it does.
   */
  const handleDelete = () => {
    confirmAndDelete(item, {onSuccess: () => navigation.goBack(), onSettled: closeMenu});
  };

  const menuAnchor = <Item title={'Item Options'} iconName={AppIcons.menu} onPress={openMenu} />;

  return (
    <AppMenu visible={visible} onDismiss={closeMenu} anchor={menuAnchor}>
      {canModify && <Menu.Item dense={false} leadingIcon={AppIcons.edit} title={'Edit'} onPress={handleEdit} />}
      {!isOwn && <Menu.Item dense={false} leadingIcon={AppIcons.report} title={'Report'} onPress={handleReport} />}
      {canModify && (
        <Menu.Item
          dense={false}
          leadingIcon={AppIcons.delete}
          title={'Delete'}
          disabled={isDeleting}
          onPress={handleDelete}
        />
      )}
      <PrivilegedMenuGroup>
        {viewer.hasModerator && (
          <ModerateMenuItem closeMenu={closeMenu} resourceID={item.itemID} resource={'quartermaster'} />
        )}
      </PrivilegedMenuGroup>
      <ShareMenuItem contentType={ShareContentType.quartermaster} contentID={item.itemID} closeMenu={closeMenu} />
      <Menu.Item
        dense={false}
        leadingIcon={AppIcons.help}
        title={'Help'}
        onPress={() => openPath(AppPaths.quartermasterHelp())}
      />
    </AppMenu>
  );
};
