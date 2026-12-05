import pluralize from 'pluralize';
import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';

/**
 * The Today card summarizing open reports and new moderator seamails and forum mentions for moderators. Reads the
 * notification data the screen already loads, so it adds no queries.
 */
export const TodayModeratorView = () => {
  const {hasModerator} = usePrivilege();
  const {preRegistrationMode} = usePreRegistration();
  const {visible, canDismiss, dismiss} = useTodayCard('moderator');
  const {data} = useUserNotificationDataQuery();
  const commonNavigation = useCommonStack();

  if (preRegistrationMode || !hasModerator || !visible || !data?.moderatorData) {
    return null;
  }

  const {openReportCount, newModeratorSeamailMessageCount, newModeratorForumMentionCount} = data.moderatorData;

  return (
    <PaddedContentView>
      <TodayCard
        icon={AppIcons.moderator}
        title={'Moderator Summary'}
        onPress={() => commonNavigation.push(CommonStackComponents.moderatorHomeScreen)}
        onDismiss={canDismiss ? dismiss : undefined}
        dismissTestID={'todayModeratorCardDismiss'}>
        {openReportCount || newModeratorSeamailMessageCount || newModeratorForumMentionCount ? (
          <>
            {!!openReportCount && (
              <Text>
                {openReportCount} open {pluralize('report', openReportCount)}
              </Text>
            )}
            {!!newModeratorSeamailMessageCount && (
              <Text>
                {newModeratorSeamailMessageCount} new {pluralize('message', newModeratorSeamailMessageCount)}
              </Text>
            )}
            {!!newModeratorForumMentionCount && (
              <Text>
                {newModeratorForumMentionCount} new {pluralize('mention', newModeratorForumMentionCount)}
              </Text>
            )}
          </>
        ) : (
          <Text>No new interactions</Text>
        )}
      </TodayCard>
    </PaddedContentView>
  );
};
