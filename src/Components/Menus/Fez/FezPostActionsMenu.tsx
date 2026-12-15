import React, {type ReactNode} from 'react';
import {Menu} from 'react-native-paper';

import {ReactionMenuItem} from '#src/Components/Menus/Items/ReactionMenuItem';
import {MenuContextBridge, useMenuContextBridge} from '#src/Components/Menus/MenuContextBridge';
import {PrivilegedMenuGroup} from '#src/Components/Menus/PrivilegedMenuGroup';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {FezType} from '#src/Enums/FezType';
import {AppIcons} from '#src/Enums/Icons';
import {ReportContentType} from '#src/Enums/ReportContentType';
import {useMenuBottomInset} from '#src/Hooks/Menu/useMenuBottomInset';
import {useModerationCacheReducer} from '#src/Hooks/Moderation/useModerationCacheReducer';
import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {pushModerateResource} from '#src/Libraries/ModerationNavigation';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {FezData, FezPostData} from '#src/Structs/ControllerStructs';
import type {ReactionTarget} from '#src/Types/Reactions';

interface FezPostActionsMenuProps {
  visible: boolean;
  closeMenu: () => void;
  anchor: ReactNode;
  fezPost: FezPostData;
  fez?: FezData;
  /** The post as a reaction target, built once by the list row. */
  reactionTarget: ReactionTarget;
}

/**
 * Overflow actions for a fez post. `fez` is optional; Report is hidden when it is omitted.
 */
export const FezPostActionsMenu = ({
  visible,
  closeMenu,
  anchor,
  fezPost,
  fez,
  reactionTarget,
}: FezPostActionsMenuProps) => {
  const {setString} = useClipboard();
  const bridged = useMenuContextBridge();
  const bottomInset = useMenuBottomInset();
  const commonNavigation = useCommonStack();
  const {primeReportPreview} = useModerationCacheReducer();
  const {hasModerator} = usePrivilege();

  const handleReport = () => {
    closeMenu();
    primeReportPreview(ReportContentType.fezPost, fezPost.postID, {kind: 'fezPost', data: fezPost});
    commonNavigation.push(CommonStackComponents.reportScreen, {
      contentType: ReportContentType.fezPost,
      contentID: fezPost.postID,
    });
  };

  return (
    <Menu bottomInset={bottomInset} visible={visible} onDismiss={closeMenu} anchor={anchor}>
      <MenuContextBridge bridged={bridged}>
        <Menu.Item
          dense={false}
          leadingIcon={AppIcons.copy}
          title={'Copy'}
          onPress={() => {
            setString(fezPost.text);
            closeMenu();
          }}
        />
        <ReactionMenuItem target={reactionTarget} closeMenu={closeMenu} />
        {fez && fez.fezType !== FezType.closed && (
          <Menu.Item dense={false} leadingIcon={AppIcons.report} title={'Report'} onPress={handleReport} />
        )}
        <PrivilegedMenuGroup trailingDivider={false}>
          {hasModerator && (
            <Menu.Item
              dense={false}
              leadingIcon={AppIcons.moderator}
              title={'Moderate'}
              onPress={() => {
                closeMenu();
                pushModerateResource(commonNavigation, 'fezpost', fezPost.postID.toString());
              }}
            />
          )}
        </PrivilegedMenuGroup>
      </MenuContextBridge>
    </Menu>
  );
};
