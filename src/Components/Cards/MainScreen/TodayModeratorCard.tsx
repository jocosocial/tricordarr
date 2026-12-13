import pluralize from 'pluralize';
import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {useTodayCardsShownContext} from '#src/Context/Contexts/TodayCardsShownContext';
import {AppIcons} from '#src/Enums/Icons';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {UserNotificationData} from '#src/Structs/ControllerStructs';

interface TodayModeratorCardInnerProps {
  moderatorData: NonNullable<UserNotificationData['moderatorData']>;
  /** Called by the card's X. Undefined (no X) when the session has no account to remember the choice. */
  onDismiss?: () => void;
}

/**
 * Body of the moderator summary: the counts that are non-zero, or a note that there is nothing new.
 */
const TodayModeratorCardInner = ({moderatorData, onDismiss}: TodayModeratorCardInnerProps) => {
  const commonNavigation = useCommonStack();
  const {openReportCount, newModeratorSeamailMessageCount, newModeratorForumMentionCount} = moderatorData;

  return (
    <TodayCard
      icon={AppIcons.moderator}
      title={'Moderator Summary'}
      onPress={() => commonNavigation.push(CommonStackComponents.moderatorHomeScreen)}
      onDismiss={onDismiss}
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
  );
};

/**
 * The Today card summarizing open reports and new moderator seamails and forum mentions for moderators. Reads the
 * notification data the screen already loads, so it adds no queries.
 */
export const TodayModeratorCard = () => {
  const shown = useTodayCardsShownContext()?.moderator;

  if (!shown) {
    return null;
  }

  return (
    <TodayModeratorCardInner
      moderatorData={shown.moderatorData}
      onDismiss={shown.canDismiss ? shown.dismiss : undefined}
    />
  );
};
