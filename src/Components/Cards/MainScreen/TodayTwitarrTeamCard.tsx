import pluralize from 'pluralize';
import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import type {UserNotificationData} from '#src/Structs/ControllerStructs';

interface TodayTwitarrTeamCardInnerProps {
  moderatorData: NonNullable<UserNotificationData['moderatorData']>;
  /** Called by the card's X. Undefined (no X) when the session has no account to remember the choice. */
  onDismiss?: () => void;
}

/**
 * Body of the Twitarr Team summary: the counts that are non-zero, or a note that there is nothing new.
 */
const TodayTwitarrTeamCardInner = ({moderatorData, onDismiss}: TodayTwitarrTeamCardInnerProps) => {
  const commonNavigation = useCommonStack();
  const seamailCount = moderatorData.newTTSeamailMessageCount ?? 0;
  const mentionCount = moderatorData.newTTForumMentionCount;

  return (
    <TodayCard
      icon={AppIcons.twitarrteam}
      title={'Twitarr Team Summary'}
      onPress={() => commonNavigation.push(CommonStackComponents.adminScreen)}
      onDismiss={onDismiss}
      dismissTestID={'todayTwitarrTeamCardDismiss'}>
      {seamailCount || mentionCount ? (
        <>
          {!!seamailCount && (
            <Text>
              {seamailCount} new {pluralize('seamail', seamailCount)}
            </Text>
          )}
          {!!mentionCount && (
            <Text>
              {mentionCount} new {pluralize('mention', mentionCount)}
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
 * The Today card summarizing new @TwitarrTeam seamails and forum mentions for Twitarr Team members. Reads the
 * notification data the screen already loads, so it adds no queries.
 */
export const TodayTwitarrTeamCard = () => {
  const {hasTwitarrTeam} = usePrivilege();
  const {preRegistrationMode} = usePreRegistration();
  const {visible, canDismiss, dismiss} = useTodayCard('twitarrTeam');
  const {data} = useUserNotificationDataQuery();

  if (preRegistrationMode || !hasTwitarrTeam || !visible || !data?.moderatorData) {
    return null;
  }

  return <TodayTwitarrTeamCardInner moderatorData={data.moderatorData} onDismiss={canDismiss ? dismiss : undefined} />;
};
