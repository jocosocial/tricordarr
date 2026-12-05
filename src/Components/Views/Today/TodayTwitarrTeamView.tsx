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
 * The Today card summarizing new @TwitarrTeam seamails and forum mentions for Twitarr Team members. Reads the
 * notification data the screen already loads, so it adds no queries.
 */
export const TodayTwitarrTeamView = () => {
  const {hasTwitarrTeam} = usePrivilege();
  const {preRegistrationMode} = usePreRegistration();
  const {visible, canDismiss, dismiss} = useTodayCard('twitarrTeam');
  const {data} = useUserNotificationDataQuery();
  const commonNavigation = useCommonStack();

  if (preRegistrationMode || !hasTwitarrTeam || !visible || !data?.moderatorData) {
    return null;
  }

  const seamailCount = data.moderatorData.newTTSeamailMessageCount ?? 0;
  const mentionCount = data.moderatorData.newTTForumMentionCount;

  return (
    <PaddedContentView>
      <TodayCard
        icon={AppIcons.twitarrteam}
        title={'Twitarr Team Summary'}
        onPress={() => commonNavigation.push(CommonStackComponents.adminScreen)}
        onDismiss={canDismiss ? dismiss : undefined}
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
    </PaddedContentView>
  );
};
