import {type BottomTabBarProps, createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import React, {useCallback, useRef} from 'react';

import {AppIcon} from '#src/Components/Icons/AppIcon';
import {AppBottomTabBar} from '#src/Components/Navigation/AppBottomTabBar';
import {type TabPressGuard, TabPressGuardContext} from '#src/Context/Contexts/TabPressGuardContext';
import {useUserNotificationData} from '#src/Context/Contexts/UserNotificationDataContext';
import {AppIcons} from '#src/Enums/Icons';
import {getBadgeDisplayValue} from '#src/Libraries/StringUtils';
import {ChatStackNavigator} from '#src/Navigation/Stacks/Chat/ChatStackNavigator';
import {ForumStackNavigator} from '#src/Navigation/Stacks/Forum/ForumStackNavigator';
import {LfgStackNavigator} from '#src/Navigation/Stacks/Lfg/LfgStackNavigator';
import {MainStackNavigator} from '#src/Navigation/Stacks/Main/MainStackNavigator';
import {ScheduleStackNavigator} from '#src/Navigation/Stacks/Schedule/ScheduleStackNavigator';
import {BottomTabComponents, type BottomTabParamList} from '#src/Navigation/Tabs/Bottom/BottomTabComponents';
import {useUserNotificationDataQuery} from '#src/Queries/Alert/NotificationQueries';

export const BottomTabNavigator = () => {
  const {data: userNotificationData} = useUserNotificationDataQuery({enabled: false});
  const {totalNewSeamail, totalNewLFG, totalNewPrivateEvent} = useUserNotificationData();
  // Set by a focused screen (useBlockTabPress) that needs to hold the user on it.
  const tabPressGuardRef = useRef<TabPressGuard | null>(null);
  const Tab = createBottomTabNavigator<BottomTabParamList>();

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
    return <AppBottomTabBar {...props} />;
  }, []);

  return (
    <TabPressGuardContext.Provider value={tabPressGuardRef}>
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
        screenOptions={{headerShown: false}}>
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
      </Tab.Navigator>
    </TabPressGuardContext.Provider>
  );
};
