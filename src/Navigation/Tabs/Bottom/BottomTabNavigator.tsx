import {type BottomTabBarProps, createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import React, {useCallback, useRef} from 'react';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {AppTabBar} from '#src/Components/Navigation/AppTabBar';
import {RailInsetContext} from '#src/Context/Contexts/RailInsetContext';
import {type TabPressGuard, TabPressGuardContext} from '#src/Context/Contexts/TabPressGuardContext';
import {useUserNotificationData} from '#src/Context/Contexts/UserNotificationDataContext';
import {AppIcons} from '#src/Enums/Icons';
import {useNavChrome} from '#src/Hooks/Layout/useNavChrome';
import {RAIL_WIDTH} from '#src/Libraries/Layout/NavRail';
import {getBadgeDisplayValue} from '#src/Libraries/StringUtils';
import {ChatStackNavigator} from '#src/Navigation/Stacks/Chat/ChatStackNavigator';
import {ForumStackNavigator} from '#src/Navigation/Stacks/Forum/ForumStackNavigator';
import {LfgStackNavigator} from '#src/Navigation/Stacks/Lfg/LfgStackNavigator';
import {MainStackNavigator} from '#src/Navigation/Stacks/Main/MainStackNavigator';
import {MoreStackNavigator} from '#src/Navigation/Stacks/More/MoreStackNavigator';
import {ScheduleStackNavigator} from '#src/Navigation/Stacks/Schedule/ScheduleStackNavigator';
import {BottomTabComponents, type BottomTabParamList} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';

export const BottomTabNavigator = () => {
  const {data: userNotificationData} = useUserNotificationDataQuery({enabled: false});
  const {totalNewSeamail, totalNewLFG, totalNewPrivateEvent} = useUserNotificationData();
  // Set by a focused screen (useBlockTabPress) that needs to hold the user on it.
  const tabPressGuardRef = useRef<TabPressGuard | null>(null);
  const Tab = createBottomTabNavigator<BottomTabParamList>();
  const navChrome = useNavChrome();

  const getIcon = useCallback((icon: string) => {
    return <AppIcon icon={icon} />;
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

  // The rail is a layout sibling of the scenes (tabBarPosition 'left'), so everything inside a scene is that much
  // narrower than the window and BottomTabBarHeightContext reads 0. Screens above the tabs on the root stack (setup, Lighter)
  // are outside this provider and keep the full window: they are deliberate exceptions with no rail (Layout.md 7.3).
  return (
    <TabPressGuardContext.Provider value={tabPressGuardRef}>
      <RailInsetContext.Provider value={navChrome === 'rail' ? RAIL_WIDTH : 0}>
        <Tab.Navigator
          initialRouteName={BottomTabComponents.homeTab}
          // firstRoute: Back from a non-Today tab root goes to Today instead of exiting.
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
          screenOptions={{headerShown: false, tabBarPosition: navChrome === 'rail' ? 'left' : 'bottom'}}>
          <Tab.Screen
            name={BottomTabComponents.homeTab}
            component={MainStackNavigator}
            options={{
              title: 'Today',
              tabBarIcon: ({focused}) => getIcon(focused ? AppIcons.homeActive : AppIcons.home),
              tabBarBadge: getBadgeDisplayValue(userNotificationData?.newAnnouncementCount),
            }}
          />
          <Tab.Screen
            name={BottomTabComponents.forumsTab}
            component={ForumStackNavigator}
            options={{
              title: 'Forums',
              tabBarIcon: ({focused}) => getIcon(focused ? AppIcons.forumActive : AppIcons.forum),
              tabBarBadge: getBadgeDisplayValue(getForumBadgeCount()),
            }}
          />
          <Tab.Screen
            name={BottomTabComponents.seamailTab}
            component={ChatStackNavigator}
            options={{
              title: 'Seamail',
              tabBarIcon: ({focused}) => getIcon(focused ? AppIcons.seamailActive : AppIcons.seamail),
              tabBarBadge: getBadgeDisplayValue(getChatBadgeCount()),
            }}
          />
          <Tab.Screen
            name={BottomTabComponents.lfgTab}
            component={LfgStackNavigator}
            options={{
              title: 'LFG',
              tabBarIcon: ({focused}) => getIcon(focused ? AppIcons.lfgActive : AppIcons.lfg),
              tabBarBadge: getBadgeDisplayValue(userNotificationData?.newFezMessageCount),
            }}
          />
          <Tab.Screen
            name={BottomTabComponents.scheduleTab}
            component={ScheduleStackNavigator}
            options={{
              title: 'Schedule',
              tabBarIcon: ({focused}) => getIcon(focused ? AppIcons.eventsActive : AppIcons.events),
            }}
          />
          <Tab.Screen
            name={BottomTabComponents.moreTab}
            component={MoreStackNavigator}
            options={{
              // Never drawn by either chrome (see isVisibleTab). Hosts the drawer destinations on the rail.
              title: 'More',
              tabBarIcon: () => getIcon(AppIcons.drawer),
            }}
          />
        </Tab.Navigator>
      </RailInsetContext.Provider>
    </TabPressGuardContext.Provider>
  );
};
