import pluralize from 'pluralize';
import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {useTodayCardsShownContext} from '#src/Context/Contexts/TodayCardsShownContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';
import type {UserNotificationData} from '#src/Structs/ControllerStructs';

interface TodayCommunitySupportCardInnerProps {
  summary: NonNullable<UserNotificationData['communitySupportData']>;
  /** Called by the card's X. Undefined (no X) when the session has no account to remember the choice. */
  onDismiss?: () => void;
}

/**
 * Body of the Community Support summary: the counts that are non-zero, or a note that there is nothing new.
 */
export const TodayCommunitySupportCardInner = ({summary, onDismiss}: TodayCommunitySupportCardInnerProps) => {
  const openDestination = useOpenDestination();
  const {openReportCount, newSeamailMessageCount, newForumMentionCount} = summary;

  return (
    <TodayCard
      icon={AppIcons.communitySupport}
      title={'Community Support Summary'}
      onPress={() => openDestination('communitySupport')}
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
  const shown = useTodayCardsShownContext()?.communitySupport;

  if (!shown) {
    return null;
  }

  return (
    <TodayCommunitySupportCardInner summary={shown.summary} onDismiss={shown.canDismiss ? shown.dismiss : undefined} />
  );
};
