import {type BottomTabBarProps, createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import React, {useCallback, useRef} from 'react';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {AppTabBar} from '#src/Components/Navigation/AppTabBar';
import {TAB_ICONS} from '#src/Components/Navigation/TabBarItems';
import {RailInsetContext} from '#src/Context/Contexts/RailInsetContext';
import {type TabPressGuard, TabPressGuardContext} from '#src/Context/Contexts/TabPressGuardContext';
import {useUserNotificationData} from '#src/Context/Contexts/UserNotificationDataContext';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {useRailWidth} from '#src/Hooks/Layout/useRailWidth';
import {DESTINATION_KEYS, getDestinationTabName} from '#src/Libraries/Drawer/Destinations';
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
 * The five main tabs, with their unread badges, plus one hidden tab per drawer destination (Layout.md section 7.2). Its tab bar draws the bottom bar or the tablet
 * rail (AppTabBar), and it publishes the rail's width to the screens beside it (RailInsetContext).
 */
export const BottomTabNavigator = () => {
  const {data: userNotificationData} = useUserNotificationDataQuery({enabled: false});
  const {totalNewSeamail, totalNewLFG, totalNewPrivateEvent} = useUserNotificationData();
  // Set by a focused screen (useBlockTabPress) that needs to hold the user on it.
  const tabPressGuardRef = useRef<TabPressGuard | null>(null);
  const navChrome = useNavChrome();
  const railWidth = useRailWidth();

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
  // lays the rail beside the scenes and reads BottomTabBarHeightContext as 0. A rail makes everything inside a scene
  // that much narrower than the window, by its current (collapsed or docked) width. Screens above the tabs on the
  // root stack (setup, Lighter) are outside this provider and keep the full window: they are deliberate exceptions
  // with no rail (Layout.md 7.1).
  return (
    <TabPressGuardContext.Provider value={tabPressGuardRef}>
      <RailInsetContext.Provider value={railWidth}>
        <Tab.Navigator
          initialRouteName={BottomTabComponents.homeTab}
          // firstRoute: Back from a non-Today tab root goes to Today instead of exiting. That includes the hidden
          // destination tabs: Back at a destination's root goes to Today, and deeper screens pop first.
          backBehavior={'firstRoute'}
          tabBar={tabBar}
          screenListeners={{
            tabPress: e => {
              const guard = tabPressGuardRef.current;
              if (guard) {
                e.preventDefault();
                guard();
              }
            },
          }}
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
            }}
          />
          {DESTINATION_KEYS.map(key => (
            <Tab.Screen key={key} name={getDestinationTabName(key)} component={DestinationStackNavigator} />
          ))}
        </Tab.Navigator>
      </RailInsetContext.Provider>
    </TabPressGuardContext.Provider>
  );
};
