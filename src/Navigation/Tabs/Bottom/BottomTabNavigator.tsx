import {type BottomTabBarProps, createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {StackActions} from '@react-navigation/native';
import React, {type ComponentProps, useCallback, useRef} from 'react';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {AppTabBar} from '#src/Components/Navigation/AppTabBar';
import {NavigationRailLayer} from '#src/Components/Navigation/NavigationRailLayer';
import {TAB_ICONS} from '#src/Components/Navigation/TabBarItems';
import {RailInsetContext} from '#src/Context/Contexts/RailInsetContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {type TabPressGuard, TabPressGuardContext} from '#src/Context/Contexts/TabPressGuardContext';
import {useUserNotificationData} from '#src/Context/Contexts/UserNotificationDataContext';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {useRailWidth} from '#src/Hooks/Layout/useRailWidth';
import {useOutboxCounts} from '#src/Hooks/Outbox/useOutbox';
import {
  DESTINATION_KEYS,
  getDestinationForTab,
  getDestinationStacksToReset,
  getDestinationTabName,
  TAB_BACK_BEHAVIOR,
} from '#src/Libraries/Drawer/Destinations';
import {withTodayHistoryFloor} from '#src/Libraries/Drawer/TabHistory';
import {navChromeHasBottomBar} from '#src/Libraries/Layout/ShellLayout';
import {getBadgeDisplayValue} from '#src/Libraries/StringUtils';
import {ChatStackNavigator} from '#src/Navigation/Stacks/Chat/ChatStackNavigator';
import {DestinationStackNavigator} from '#src/Navigation/Stacks/Destination/DestinationStackNavigator';
import {ForumStackNavigator} from '#src/Navigation/Stacks/Forum/ForumStackNavigator';
import {LfgStackNavigator} from '#src/Navigation/Stacks/Lfg/LfgStackNavigator';
import {MainStackNavigator} from '#src/Navigation/Stacks/Main/MainStackNavigator';
import {ScheduleStackNavigator} from '#src/Navigation/Stacks/Schedule/ScheduleStackNavigator';
import {BottomTabComponents, type BottomTabParamList} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';

// Created once at module scope: a navigator created during render is a new component type on every render.
const Tab = createBottomTabNavigator<BottomTabParamList>();

/**
 * Router overrides that keep Today as the floor of the tab history (`withTodayHistoryFloor`) on every state the router
 * produces: the initial state, a restored one, and the result of each action. Module scope and pure, as
 * `UNSTABLE_router` requires.
 */
const todayFloorRouter: ComponentProps<typeof Tab.Navigator>['UNSTABLE_router'] = original => ({
  getInitialState: options => withTodayHistoryFloor(original.getInitialState(options), BottomTabComponents.homeTab),
  getRehydratedState: (partialState, options) =>
    withTodayHistoryFloor(original.getRehydratedState(partialState, options), BottomTabComponents.homeTab),
  getStateForAction: (state, action, options) => {
    const next = original.getStateForAction(state, action, options);
    return next ? withTodayHistoryFloor(next, BottomTabComponents.homeTab) : next;
  },
});

/**
 * The five main tabs, with their unread badges (Schedule's is the outbox's unsent count, in the warning color), plus
 * one hidden tab per drawer destination. It has the bottom bar (AppTabBar) or the tablet rail (NavigationRailLayer), and
 * publishes the width the rail takes to the screens beside it (RailInsetContext).
 */
export const BottomTabNavigator = () => {
  const {data: userNotificationData} = useUserNotificationDataQuery({enabled: false});
  const {totalNewSeamail, totalNewLFG, totalNewPrivateEvent} = useUserNotificationData();
  // Set by a focused screen (useBlockTabPress) that needs to hold the user on it.
  const tabPressGuardRef = useRef<TabPressGuard | null>(null);
  const navChrome = useNavChrome();
  const railWidth = useRailWidth();
  const {schedulePending: outboxPending} = useOutboxCounts();
  const {commonStyles} = useStyles();

  const getIcon = useCallback((routeName: string, focused: boolean) => {
    const icons = TAB_ICONS[routeName];
    return <AppIcon icon={focused ? icons.active : icons.inactive} />;
  }, []);

  const getChatBadgeCount = useCallback(() => {
    let count = totalNewSeamail(userNotificationData);
    count += totalNewLFG(userNotificationData);
    count += totalNewPrivateEvent(userNotificationData);
    if (userNotificationData?.moderatorData?.newModeratorSeamailMessageCount) {
      count += userNotificationData.moderatorData.newModeratorSeamailMessageCount;
    }
    if (userNotificationData?.moderatorData?.newTTSeamailMessageCount) {
      count += userNotificationData.moderatorData.newTTSeamailMessageCount;
    }
    if (userNotificationData?.communitySupportData?.newSeamailMessageCount) {
      count += userNotificationData.communitySupportData.newSeamailMessageCount;
    }
    return count;
  }, [userNotificationData, totalNewSeamail, totalNewLFG, totalNewPrivateEvent]);

  const getForumBadgeCount = useCallback(() => {
    let count = userNotificationData?.newForumMentionCount || 0;
    userNotificationData?.alertWords.map(alertData => {
      count += alertData.newForumMentionCount;
    });
    if (userNotificationData?.moderatorData?.newModeratorForumMentionCount) {
      count += userNotificationData.moderatorData.newModeratorForumMentionCount;
    }
    if (userNotificationData?.moderatorData?.newTTForumMentionCount) {
      count += userNotificationData.moderatorData.newTTForumMentionCount;
    }
    if (userNotificationData?.communitySupportData?.newForumMentionCount) {
      count += userNotificationData.communitySupportData.newForumMentionCount;
    }
    return count;
  }, [userNotificationData]);

  const tabBar = useCallback((props: BottomTabBarProps) => {
    return <AppTabBar {...props} />;
  }, []);

  // Without a bottom bar the tab bar goes to the left (tabBarPosition 'left'), which is how React Navigation both
  // leaves room for the rail beside the scenes and reads BottomTabBarHeightContext as 0. Screens above the tabs on the
  // root stack (setup, Lighter) are outside this provider and keep the full window: they are deliberate exceptions
  // with no rail.
  return (
    <TabPressGuardContext.Provider value={tabPressGuardRef}>
      <RailInsetContext.Provider value={railWidth}>
        <NavigationRailLayer>
          <Tab.Navigator
            initialRouteName={BottomTabComponents.homeTab}
            // What Back does at the top of a tab is one switch, TAB_BACK_BEHAVIOR ('history': Back returns to the tab the
            // user came from; 'firstRoute': Back goes to Today). Deeper screens pop their stack first. A destination root
            // on a phone also has a header Back arrow that follows it (useDestinationBack). todayFloorRouter makes
            // Today the bottom of that history, so Back from Today never goes to another tab.
            backBehavior={TAB_BACK_BEHAVIOR}
            UNSTABLE_router={todayFloorRouter}
            tabBar={tabBar}
            screenListeners={({navigation}) => ({
              tabPress: e => {
                const guard = tabPressGuardRef.current;
                if (guard) {
                  e.preventDefault();
                  guard();
                  return;
                }
                // On the phone a main tab is home base: pressing one clears the destinations the user wandered into, so
                // opening one from the drawer later starts at its root. Destination tabs emit tabPress too (drawer
                // rows); only a main tab's press resets, and the rail chrome keeps every destination's history.
                const state = navigation.getState();
                const pressed = state.routes.find(route => route.key === e.target);
                if (navChromeHasBottomBar(navChrome) && pressed && !getDestinationForTab(pressed.name)) {
                  const targets = getDestinationStacksToReset(state);
                  // After the tab switch, so the focused destination does not visibly pop on its way out.
                  setTimeout(
                    () => targets.forEach(target => navigation.dispatch({...StackActions.popToTop(), target})),
                    0,
                  );
                }
              },
            })}
            screenOptions={{headerShown: false, tabBarPosition: navChromeHasBottomBar(navChrome) ? 'bottom' : 'left'}}>
            <Tab.Screen
              name={BottomTabComponents.homeTab}
              component={MainStackNavigator}
              options={{
                title: 'Today',
                tabBarIcon: ({focused}) => getIcon(BottomTabComponents.homeTab, focused),
                tabBarBadge: getBadgeDisplayValue(userNotificationData?.newAnnouncementCount),
              }}
            />
            <Tab.Screen
              name={BottomTabComponents.forumsTab}
              component={ForumStackNavigator}
              options={{
                title: 'Forums',
                tabBarIcon: ({focused}) => getIcon(BottomTabComponents.forumsTab, focused),
                tabBarBadge: getBadgeDisplayValue(getForumBadgeCount()),
              }}
            />
            <Tab.Screen
              name={BottomTabComponents.seamailTab}
              component={ChatStackNavigator}
              options={{
                title: 'Seamail',
                tabBarIcon: ({focused}) => getIcon(BottomTabComponents.seamailTab, focused),
                tabBarBadge: getBadgeDisplayValue(getChatBadgeCount()),
              }}
            />
            <Tab.Screen
              name={BottomTabComponents.lfgTab}
              component={LfgStackNavigator}
              options={{
                title: 'LFG',
                tabBarIcon: ({focused}) => getIcon(BottomTabComponents.lfgTab, focused),
                tabBarBadge: getBadgeDisplayValue(userNotificationData?.newFezMessageCount),
              }}
            />
            <Tab.Screen
              name={BottomTabComponents.scheduleTab}
              component={ScheduleStackNavigator}
              options={{
                title: 'Schedule',
                tabBarIcon: ({focused}) => getIcon(BottomTabComponents.scheduleTab, focused),
                tabBarBadge: getBadgeDisplayValue(outboxPending),
                tabBarBadgeStyle: commonStyles.badgeWarning,
              }}
            />
            {DESTINATION_KEYS.map(key => (
              <Tab.Screen key={key} name={getDestinationTabName(key)} component={DestinationStackNavigator} />
            ))}
          </Tab.Navigator>
        </NavigationRailLayer>
      </RailInsetContext.Provider>
    </TabPressGuardContext.Provider>
  );
};
