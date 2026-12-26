import type {StackScreenProps} from '@react-navigation/stack';
import React, {type ReactElement, useCallback, useEffect, useRef} from 'react';
import {View} from 'react-native';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {TodayAnnouncementCards} from '#src/Components/Cards/MainScreen/TodayAnnouncementCards';
import {TodayAppUpdateCard} from '#src/Components/Cards/MainScreen/TodayAppUpdateCard';
import {TodayClockWarningCard} from '#src/Components/Cards/MainScreen/TodayClockWarningCard';
import {TodayCommunitySupportCard} from '#src/Components/Cards/MainScreen/TodayCommunitySupportCard';
import {TodayDailyThemeCard} from '#src/Components/Cards/MainScreen/TodayDailyThemeCard';
import {TodayHeaderCard} from '#src/Components/Cards/MainScreen/TodayHeaderCard';
import {TodayModeratorCard} from '#src/Components/Cards/MainScreen/TodayModeratorCard';
import {TodayPlannerCard} from '#src/Components/Cards/MainScreen/TodayPlannerCard';
import {TodayPreRegistrationCard} from '#src/Components/Cards/MainScreen/TodayPreRegistrationCard';
import {TodayTimezoneWarningCard} from '#src/Components/Cards/MainScreen/TodayTimezoneWarningCard';
import {TodayTwitarrTeamCard} from '#src/Components/Cards/MainScreen/TodayTwitarrTeamCard';
import {TodayWelcomeAboardCard} from '#src/Components/Cards/MainScreen/TodayWelcomeAboardCard';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {MainAccountMenu} from '#src/Components/Menus/MainAccountMenu';
import {NotificationsMenu} from '#src/Components/Menus/NotificationsMenu';
import {TodayHeaderTitle} from '#src/Components/Navigation/TodayHeaderTitle';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {TodayCardColumns, TodayCardsView} from '#src/Components/Views/Today/TodayCardsView';
import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useFormFactor} from '#src/Context/Contexts/FormFactorContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {TodayCardsShownContext} from '#src/Context/Contexts/TodayCardsShownContext';
import {useTodayCardsShown} from '#src/Hooks/Account/useTodayCardShown';
import {useAvailableWidth} from '#src/Hooks/Layout/useAvailableWidth';
import {useShellLayout} from '#src/Hooks/Layout/useShellLayout';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useClientConfig} from '#src/Hooks/Server/useClientConfig';
import {useMaintenanceBlocked} from '#src/Hooks/Server/useMaintenanceBlocked';
import {getPaneWidth} from '#src/Libraries/Layout/LayoutPresets';
import {navChromeHasRailFooter} from '#src/Libraries/Layout/ShellLayout';
import {getTodayColumns, type TodayCardSlot} from '#src/Libraries/Layout/TodayColumns';
import type {MainStackComponents, MainStackParamList} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {useTimeZoneChangesQuery} from '#src/Queries/Admin/TimeZoneQueries';
import {useAnnouncementsQuery} from '#src/Queries/Alert/AnnouncementQueries';
import {useDailyThemeQuery} from '#src/Queries/Alert/DailyThemeQueries';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';
import {useUserFavoritesQuery} from '#src/Queries/Users/UserFavoriteQueries';

type Props = StackScreenProps<MainStackParamList, typeof MainStackComponents.mainScreen>;

/**
 * The Today tab's root: the day's cards, with the drawer button and (on phones) the notifications and account menus in
 * its header.
 */
export const TodayScreen = ({navigation}: Props) => {
  const {getLeftMainHeaderButtons} = useDrawer();
  const {navChrome} = useShellLayout();
  const cardsShown = useTodayCardsShown();
  const {isTabletLayout} = useFormFactor();
  const availableWidth = useAvailableWidth();
  const columns = getTodayColumns({availableWidth, isTabletLayout, shown: cardsShown});
  // These queries are disabled to prevent bombarding the server on app launch. Some will fire anyway such as themes or
  // announcements but typically have a higher than usual stale time.
  // The rest are here for pull-to-refetch.
  // The exception is UserNotificationData because that needs to more aggressively re-fire. But because I put it in
  // state rather than reference the query it rarely organically refetches.
  const {refetch: refetchThemes} = useDailyThemeQuery({enabled: false});
  const {refetch: refetchAnnouncements} = useAnnouncementsQuery({enabled: false});
  const {refetch: refetchFavorites} = useUserFavoritesQuery({enabled: false});
  const {refetch: refetchUserNotificationData} = useUserNotificationDataQuery({enabled: false});
  const {refetch: refetchProfile} = useUserProfileQuery({enabled: false});
  const {refetch: refetchClientConfig} = useClientConfig({enabled: false});
  const {refetch: refetchTimeZoneChanges} = useTimeZoneChangesQuery({enabled: false});

  // Set by TodayPlannerCard, which owns the day-dependent planner queries, so pull-to-refresh can refetch them.
  const refetchPlannerRef = useRef<(() => Promise<unknown>) | null>(null);

  const {isLoggedIn} = useSession();
  const {preRegistrationMode} = usePreRegistration();
  const isBlocked = useMaintenanceBlocked();
  const {updateClientSettings} = useClientSettings();
  const {refreshing, onRefresh} = useRefresh({
    refresh: useCallback(async () => {
      var refreshes: Promise<any>[] = [refetchClientConfig(), refetchTimeZoneChanges()];
      // Maintenance mode refuses the rest, so ask whether it is over instead.
      if (isBlocked) {
        refreshes.push(updateClientSettings());
        await Promise.all(refreshes);
        return;
      }
      refreshes.push(refetchAnnouncements());
      // These queries not available in pre-registration mode.
      if (!preRegistrationMode) {
        refreshes.push(refetchThemes(), refetchUserNotificationData());
        if (isLoggedIn) {
          // useUserProfileQuery is here because the menu has the users picture.
          // useUserFavoritesQuery is here because the favorites list is sneakily used
          // in various places within the app that are not worth refetching directly in.
          refreshes.push(refetchProfile(), refetchFavorites());
          if (refetchPlannerRef.current) {
            refreshes.push(refetchPlannerRef.current());
          }
        }
      }
      await Promise.all(refreshes);
    }, [
      preRegistrationMode,
      isLoggedIn,
      isBlocked,
      updateClientSettings,
      refetchAnnouncements,
      refetchThemes,
      refetchUserNotificationData,
      refetchProfile,
      refetchFavorites,
      refetchClientConfig,
      refetchTimeZoneChanges,
    ]),
  });

  // On the rail chrome the bell and account live in the rail's footer, so the header carries neither.
  const getRightMainHeaderButtons = useCallback(() => {
    if (navChromeHasRailFooter(navChrome)) {
      return null;
    }
    return (
      <View>
        <MaterialHeaderButtons>
          {isLoggedIn && <NotificationsMenu />}
          <MainAccountMenu />
        </MaterialHeaderButtons>
      </View>
    );
  }, [isLoggedIn, navChrome]);

  const getTitle = useCallback(() => <TodayHeaderTitle />, []);

  useEffect(() => {
    navigation.setOptions({
      headerLeft: getLeftMainHeaderButtons,
      headerRight: getRightMainHeaderButtons,
      headerTitle: getTitle,
    });
  }, [getLeftMainHeaderButtons, getRightMainHeaderButtons, getTitle, navigation]);

  const cards: Record<TodayCardSlot, ReactElement> = {
    header: <TodayHeaderCard key={'header'} />,
    timezoneWarning: <TodayTimezoneWarningCard key={'timezoneWarning'} />,
    clockWarning: <TodayClockWarningCard key={'clockWarning'} />,
    announcements: <TodayAnnouncementCards key={'announcements'} />,
    preRegistration: <TodayPreRegistrationCard key={'preRegistration'} />,
    welcomeAboard: <TodayWelcomeAboardCard key={'welcomeAboard'} />,
    dailyTheme: <TodayDailyThemeCard key={'dailyTheme'} />,
    planner: <TodayPlannerCard key={'planner'} refetchRef={refetchPlannerRef} />,
    moderator: <TodayModeratorCard key={'moderator'} />,
    twitarrTeam: <TodayTwitarrTeamCard key={'twitarrTeam'} />,
    communitySupport: <TodayCommunitySupportCard key={'communitySupport'} />,
    appUpdate: <TodayAppUpdateCard key={'appUpdate'} />,
  };
  // One column reads better at the reading width; several share the whole screen.
  const hasColumns = columns.length > 1;
  // Only the planner makes a third column. Beside one other column it takes an equal half.
  const hasThreeColumns = columns.length === 3;

  return (
    <AppView contentWidth={hasColumns ? 'full' : 'reading'}>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <TodayCardsShownContext.Provider value={cardsShown}>
          {hasColumns ? (
            <TodayCardColumns
              columns={columns.map(slots => slots.map(slot => cards[slot]))}
              lastColumnMaxWidth={hasThreeColumns ? getPaneWidth('list', availableWidth) : undefined}
            />
          ) : (
            <TodayCardsView>{columns[0]?.map(slot => cards[slot])}</TodayCardsView>
          )}
        </TodayCardsShownContext.Provider>
      </ScrollingContentView>
    </AppView>
  );
};
