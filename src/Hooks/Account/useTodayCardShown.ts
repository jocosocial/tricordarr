import {compareVersions} from 'compare-versions';
import {useMemo} from 'react';
import DeviceInfo from 'react-native-device-info';

import {useFeature} from '#src/Context/Contexts/FeatureContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {useTodayCard} from '#src/Hooks/Account/useTodayCard';
import {useClientConfig} from '#src/Hooks/Server/useClientConfig';
import {useDailyTheme} from '#src/Hooks/UI/useDailyTheme';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';

/**
 * Whether each Today card below the banners is showing. The Today screen calls them all once (useTodayCardsShown) and
 * provides the result through TodayCardsShownContext; each card's outer component reads its own entry and decides from
 * it, and the screen sizes its columns from the same values. Each returns what the card needs to render (or `true`)
 * when shown, and a falsy value when hidden.
 */

/** The daily theme card: shown outside pre-registration when today has a theme and the card is not dismissed. */
export const useTodayDailyThemeCardShown = () => {
  const {preRegistrationMode} = usePreRegistration();
  const dailyTheme = useDailyTheme(!preRegistrationMode);
  const {visible, canDismiss, dismiss} = useTodayCard('dailyTheme');
  if (preRegistrationMode || !dailyTheme || !visible) {
    return undefined;
  }
  return {dailyTheme, canDismiss, dismiss};
};

/** The planner card: shown to a logged in user outside pre-registration, with personal events on and the card not dismissed. */
export const useTodayPlannerCardShown = () => {
  const {isLoggedIn} = useSession();
  const {preRegistrationMode} = usePreRegistration();
  const {getIsDisabled} = useFeature();
  const {visible, canDismiss, dismiss} = useTodayCard('dayPlanner');
  if (!isLoggedIn || preRegistrationMode || getIsDisabled(SwiftarrFeature.personalevents) || !visible) {
    return undefined;
  }
  return {canDismiss, dismiss};
};

/** The moderator summary card: shown to moderators outside pre-registration once the moderator data has loaded. */
export const useTodayModeratorCardShown = () => {
  const {hasModerator} = usePrivilege();
  const {preRegistrationMode} = usePreRegistration();
  const {visible, canDismiss, dismiss} = useTodayCard('moderator');
  const {data} = useUserNotificationDataQuery();
  if (preRegistrationMode || !hasModerator || !visible || !data?.moderatorData) {
    return undefined;
  }
  return {moderatorData: data.moderatorData, canDismiss, dismiss};
};

/** The Twitarr Team summary card: shown to Twitarr Team members outside pre-registration once the data has loaded. */
export const useTodayTwitarrTeamCardShown = () => {
  const {hasTwitarrTeam} = usePrivilege();
  const {preRegistrationMode} = usePreRegistration();
  const {visible, canDismiss, dismiss} = useTodayCard('twitarrTeam');
  const {data} = useUserNotificationDataQuery();
  if (preRegistrationMode || !hasTwitarrTeam || !visible || !data?.moderatorData) {
    return undefined;
  }
  return {moderatorData: data.moderatorData, canDismiss, dismiss};
};

/** The Community Support summary card: shown when the server sent the summary, which only role holders receive. */
export const useTodayCommunitySupportCardShown = () => {
  const {preRegistrationMode} = usePreRegistration();
  const {visible, canDismiss, dismiss} = useTodayCard('communitySupport');
  const {data} = useUserNotificationDataQuery();
  const summary = data?.communitySupportData;
  if (preRegistrationMode || !visible || !summary) {
    return undefined;
  }
  return {summary, canDismiss, dismiss};
};

/** The app update card: shown when the server reports a newer app version than this one. */
export const useTodayAppUpdateCardShown = () => {
  const {data} = useClientConfig();
  const currentVersion = DeviceInfo.getVersion();
  const latestVersion = data?.spec.latestVersion;
  if (!latestVersion) {
    return undefined;
  }
  try {
    return compareVersions(currentVersion, latestVersion) < 0 ? {currentVersion, latestVersion} : undefined;
  } catch {
    return undefined;
  }
};

/**
 * Every Today card's visibility, computed once by the Today screen and provided through TodayCardsShownContext. The
 * left and right column flags come from the same values (getTodayColumnsShown), so the columns match what renders.
 */
export const useTodayCardsShown = () => {
  const dailyTheme = useTodayDailyThemeCardShown();
  const planner = useTodayPlannerCardShown();
  const moderator = useTodayModeratorCardShown();
  const twitarrTeam = useTodayTwitarrTeamCardShown();
  const communitySupport = useTodayCommunitySupportCardShown();
  const appUpdate = useTodayAppUpdateCardShown();
  return useMemo(
    () => ({dailyTheme, planner, moderator, twitarrTeam, communitySupport, appUpdate}),
    [dailyTheme, planner, moderator, twitarrTeam, communitySupport, appUpdate],
  );
};

export type TodayCardsShown = ReturnType<typeof useTodayCardsShown>;
