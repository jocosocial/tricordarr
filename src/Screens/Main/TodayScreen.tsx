import type {StackScreenProps} from '@react-navigation/stack';
import React, {useCallback, useEffect, useRef} from 'react';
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
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {TodayCardsShownContext} from '#src/Context/Contexts/TodayCardsShownContext';
import {useTodayCardsShown} from '#src/Hooks/Account/useTodayCardShown';
import {useShellLayout} from '#src/Hooks/Layout/useShellLayout';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useClientConfig} from '#src/Hooks/Server/useClientConfig';
import {navChromeHasRailFooter} from '#src/Libraries/Layout/ShellLayout';
import {getTodayColumnsShown, shouldSplitTodayColumns} from '#src/Libraries/Layout/TodayColumns';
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
  const {contentColumn, navChrome} = useShellLayout();
  const cardsShown = useTodayCardsShown();
  const columnsShown = getTodayColumnsShown(cardsShown);
  // The wide column only while the cards actually split into two columns; a single stack reads better at the reading
  // column's width.
  const splitColumns = shouldSplitTodayColumns({
    isExpanded: contentColumn === 'wide',
    showLeft: columnsShown.left,
    showRight: columnsShown.right,
  });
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
  const {isAccessRestricted} = useClientSettings();
  const {refreshing, onRefresh} = useRefresh({
    refresh: useCallback(async () => {
      var refreshes: Promise<any>[] = [refetchClientConfig(), refetchTimeZoneChanges()];
      // When logged out, only fire these if the server would actually allow anonymous access.
      if (isLoggedIn || !isAccessRestricted) {
        refreshes.push(refetchAnnouncements());
      }
      // These queries not available in pre-registration mode.
      if (!preRegistrationMode) {
        if (isLoggedIn || !isAccessRestricted) {
          refreshes.push(refetchThemes(), refetchUserNotificationData());
        }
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
      isAccessRestricted,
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

  // Expanded widths split the cards below the banners into two columns (TodayCardColumns) when both have a card.
  // Everything else stacks, in the order listed.
  return (
    <AppView contentWidth={splitColumns ? 'wide' : 'reading'}>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <TodayCardsShownContext.Provider value={cardsShown}>
          <TodayCardsView>
            <TodayHeaderCard />
            <TodayTimezoneWarningCard />
            <TodayClockWarningCard />
            <TodayAnnouncementCards />
            <TodayPreRegistrationCard />
            <TodayWelcomeAboardCard />
            <TodayCardColumns
              showLeft={columnsShown.left}
              showRight={columnsShown.right}
              left={
                <>
                  <TodayDailyThemeCard />
                  <TodayPlannerCard refetchRef={refetchPlannerRef} />
                </>
              }
              right={
                <>
                  <TodayModeratorCard />
                  <TodayTwitarrTeamCard />
                  <TodayCommunitySupportCard />
                  <TodayAppUpdateCard />
                </>
              }
            />
          </TodayCardsView>
        </TodayCardsShownContext.Provider>
      </ScrollingContentView>
    </AppView>
  );
};
