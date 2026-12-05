import pluralize from 'pluralize';
import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {AppIcons} from '#src/Enums/Icons';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';

/**
 * The Today card summarizing open reports and new interactions for Community Support. The server only sends
 * `communitySupportData` to the role holders and TwitarrTeam and above, so its presence decides who sees the card. Reads
 * the notification data the screen already loads, so it adds no queries.
 */
export const TodayCommunitySupportView = () => {
  const {preRegistrationMode} = usePreRegistration();
  const {visible, canDismiss, dismiss} = useTodayCard('communitySupport');
  const {data} = useUserNotificationDataQuery();
  const commonNavigation = useCommonStack();

  const summary = data?.communitySupportData;
  if (preRegistrationMode || !visible || !summary) {
    return null;
  }

  const {openReportCount, newSeamailMessageCount, newForumMentionCount} = summary;

  return (
    <PaddedContentView>
      <TodayCard
        icon={AppIcons.communitySupport}
        title={'Community Support Summary'}
        onPress={() => commonNavigation.push(CommonStackComponents.communitySupportHomeScreen)}
        onDismiss={canDismiss ? dismiss : undefined}
        dismissTestID={'todayCommunitySupportCardDismiss'}>
        {openReportCount || newSeamailMessageCount || newForumMentionCount ? (
          <>
            {!!openReportCount && (
              <Text>
                {openReportCount} open {pluralize('report', openReportCount)}
              </Text>
            )}
            {!!newSeamailMessageCount && (
              <Text>
                {newSeamailMessageCount} new {pluralize('message', newSeamailMessageCount)}
              </Text>
            )}
            {!!newForumMentionCount && (
              <Text>
                {newForumMentionCount} new {pluralize('mention', newForumMentionCount)}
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
