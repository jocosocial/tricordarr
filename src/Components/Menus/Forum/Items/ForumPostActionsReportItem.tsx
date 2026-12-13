import React from 'react';
import {Menu} from 'react-native-paper';

import {AppIcons} from '#src/Enums/Icons';
import {ReportContentType} from '#src/Enums/ReportContentType';
import {useModerationCacheReducer} from '#src/Hooks/Moderation/useModerationCacheReducer';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {PostData} from '#src/Structs/ControllerStructs';

interface ForumPostActionsReportItemProps {
  closeMenu: () => void;
  forumPost: PostData;
}

export const ForumPostActionsReportItem = ({closeMenu, forumPost}: ForumPostActionsReportItemProps) => {
  const navigation = useCommonStack();
  const {primeReportPreview} = useModerationCacheReducer();

  const handleReport = () => {
    closeMenu();
    primeReportPreview(ReportContentType.forumPost, forumPost.postID, {kind: 'forumPost', data: forumPost});
    navigation.push(CommonStackComponents.reportScreen, {
      contentType: ReportContentType.forumPost,
      contentID: forumPost.postID,
    });
  };

  return <Menu.Item title={'Report'} dense={false} leadingIcon={AppIcons.report} onPress={handleReport} />;
};
