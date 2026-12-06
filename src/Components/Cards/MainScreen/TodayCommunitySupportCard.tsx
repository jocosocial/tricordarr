import pluralize from 'pluralize';
import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {AppIcons} from '#src/Enums/Icons';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import type {UserNotificationData} from '#src/Structs/ControllerStructs';

interface TodayCommunitySupportCardInnerProps {
  summary: NonNullable<UserNotificationData['communitySupportData']>;
  /** Called by the card's X. Undefined (no X) when the session has no account to remember the choice. */
  onDismiss?: () => void;
}

/**
 * Body of the Community Support summary: the counts that are non-zero, or a note that there is nothing new.
 */
const TodayCommunitySupportCardInner = ({summary, onDismiss}: TodayCommunitySupportCardInnerProps) => {
  const commonNavigation = useCommonStack();
  const {openReportCount, newSeamailMessageCount, newForumMentionCount} = summary;

  return (
    <TodayCard
      icon={AppIcons.communitySupport}
      title={'Community Support Summary'}
      onPress={() => commonNavigation.push(CommonStackComponents.communitySupportHomeScreen)}
      onDismiss={onDismiss}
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
  );
};

/**
 * The Today card summarizing open reports and new interactions for Community Support. The server only sends
 * `communitySupportData` to the role holders and TwitarrTeam and above, so its presence decides who sees the card. Reads
 * the notification data the screen already loads, so it adds no queries.
 */
export const TodayCommunitySupportCard = () => {
  const {preRegistrationMode} = usePreRegistration();
  const {visible, canDismiss, dismiss} = useTodayCard('communitySupport');
  const {data} = useUserNotificationDataQuery();

  const summary = data?.communitySupportData;
  if (preRegistrationMode || !visible || !summary) {
    return null;
  }

  return <TodayCommunitySupportCardInner summary={summary} onDismiss={canDismiss ? dismiss : undefined} />;
};
