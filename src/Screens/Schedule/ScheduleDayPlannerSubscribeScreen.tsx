import React from 'react';
import {Text} from 'react-native-paper';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {useSwiftarrQueryClient} from '#src/Context/Contexts/SwiftarrQueryClientContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppIcons} from '#src/Enums/Icons';
import {useClipboard} from '#src/Hooks/UI/useClipboard';
import {useOpenExternalUrl} from '#src/Hooks/UI/useOpenExternalUrl';
import {AppPaths} from '#src/Libraries/AppPaths';
import {getDayPlannerFeedUrl, toWebcalUrl} from '#src/Libraries/DayPlannerFeed';
import {isAndroid} from '#src/Libraries/Platform/Detection';
import {useUserWhoamiQuery} from '#src/Queries/User/UserQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';

const NO_HANDLER_MESSAGE = isAndroid
  ? 'No calendar app can subscribe to this. Install an ICS subscription app such as ICSx5, or copy the URL.'
  : 'Unable to open the calendar subscription. Copy the URL and add it manually in your calendar app.';

/**
 * Explains how to subscribe a calendar app to the user's Day Planner feed, and offers to open the
 * subscription or copy its URL.
 */
export const ScheduleDayPlannerSubscribeScreen = () => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpPath={AppPaths.scheduleDayPlannerHelp()}>
        <DisabledFeatureScreen feature={SwiftarrFeature.personalevents} urlPath={'/dayplanner/subscribe'}>
          <ScheduleDayPlannerSubscribeScreenGate />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

/** Waits for the current username, which the feed URL is built from. */
const ScheduleDayPlannerSubscribeScreenGate = () => {
  const {data, error, refetch} = useUserWhoamiQuery();
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load your account.'}>
      {user => <ScheduleDayPlannerSubscribeScreenInner username={user.username} />}
    </LoadGateView>
  );
};

const ScheduleDayPlannerSubscribeScreenInner = ({username}: {username: string}) => {
  const {serverUrl} = useSwiftarrQueryClient();
  const {setString} = useClipboard();
  const openExternalUrl = useOpenExternalUrl(NO_HANDLER_MESSAGE);
  const feedUrl = getDayPlannerFeedUrl(serverUrl, username);

  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <PaddedContentView padTop={true}>
          <Text>
            Subscribe your calendar app to your Day Planner. Your followed events, joined LFGs and private events show
            up in your calendar, and the calendar app keeps them up to date.
          </Text>
        </PaddedContentView>
        <PaddedContentView>
          <Text>
            Your calendar app will ask for a username and password. Enter your Twitarr username ({username}) and
            password. Twitarr does not fill them in for you.
          </Text>
        </PaddedContentView>
        <PaddedContentView>
          <Text>
            {isAndroid
              ? 'Android needs an ICS subscription app such as ICSx5 for this. Google Calendar cannot subscribe because it cannot reach the ship.'
              : 'To stop syncing, remove the subscription in Settings > Calendar > Accounts.'}
          </Text>
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'day-planner-subscribe-button'}
            buttonText={'Subscribe'}
            icon={AppIcons.calendarSync}
            onPress={() => openExternalUrl(toWebcalUrl(feedUrl))}
          />
        </PaddedContentView>
        <PaddedContentView>
          <PrimaryActionButton
            testID={'day-planner-copy-url-button'}
            buttonText={'Copy URL'}
            icon={AppIcons.copy}
            onPress={() => setString(feedUrl)}
          />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};
