import React from 'react';

import {useDrawer} from '#src/Context/Contexts/DrawerContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {renderMaintenanceLayout} from '#src/Navigation/MaintenanceLayout';
import {createSplitStackNavigator} from '#src/Navigation/Split/SplitStackNavigator';
import {CommonScreens} from '#src/Navigation/Stacks/Common/CommonScreens';
import {ForumStackComponents, type ForumStackParamList} from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import {ForumCategoriesScreen} from '#src/Screens/Forum/ForumCategoriesScreen';
import {ForumPostAlertwordScreen} from '#src/Screens/Forum/Post/ForumPostAlertwordScreen';
import {ForumPostFavoriteScreen} from '#src/Screens/Forum/Post/ForumPostFavoriteScreen';
import {ForumPostSelfScreen} from '#src/Screens/Forum/Post/ForumPostSelfScreen';
import {ForumThreadFavoritesScreen} from '#src/Screens/Forum/Thread/ForumThreadFavoritesScreen';
import {ForumThreadMutesScreen} from '#src/Screens/Forum/Thread/ForumThreadMutesScreen';
import {ForumThreadOwnedScreen} from '#src/Screens/Forum/Thread/ForumThreadOwnedScreen';
import {ForumThreadRecentScreen} from '#src/Screens/Forum/Thread/ForumThreadRecentScreen';
import {ForumThreadUnreadScreen} from '#src/Screens/Forum/Thread/ForumThreadUnreadScreen';

// Beware: https://github.com/react-navigation/react-navigation/issues/10802
const Stack = createSplitStackNavigator<ForumStackParamList>();

/** What the right pane says while no thread is open (a tablet with room for two panes). */
const EMPTY_PANE = {
  icon: AppIcons.forum,
  title: 'No forum selected',
  text: 'Choose a thread from the list. It opens here.',
};

export const ForumStackNavigator = () => {
  const {screenOptions} = useStyles();
  const {getLeftMainHeaderButtons} = useDrawer();

  return (
    <Stack.Navigator
      initialRouteName={ForumStackComponents.forumCategoriesScreen}
      screenLayout={renderMaintenanceLayout}
      screenOptions={{...screenOptions, headerShown: true}}
      emptyPane={EMPTY_PANE}>
      <Stack.Screen
        name={ForumStackComponents.forumCategoriesScreen}
        component={ForumCategoriesScreen}
        options={{
          headerLeft: getLeftMainHeaderButtons,
          title: 'Categories',
        }}
      />
      <Stack.Screen
        name={ForumStackComponents.forumPostSelfScreen}
        component={ForumPostSelfScreen}
        options={{title: 'Your Posts'}}
      />
      <Stack.Screen
        name={ForumStackComponents.forumPostFavoriteScreen}
        component={ForumPostFavoriteScreen}
        options={{title: 'Favorite Posts'}}
      />
      <Stack.Screen
        name={ForumStackComponents.forumFavoritesScreen}
        component={ForumThreadFavoritesScreen}
        options={{title: 'Favorite Forums'}}
      />
      <Stack.Screen
        name={ForumStackComponents.forumMutesScreen}
        component={ForumThreadMutesScreen}
        options={{title: 'Muted Forums'}}
      />
      <Stack.Screen
        name={ForumStackComponents.forumOwnedScreen}
        component={ForumThreadOwnedScreen}
        options={{title: 'Your Forums'}}
      />
      <Stack.Screen
        name={ForumStackComponents.forumRecentScreen}
        component={ForumThreadRecentScreen}
        options={{title: 'Recently Viewed'}}
      />
      <Stack.Screen
        name={ForumStackComponents.forumUnreadScreen}
        component={ForumThreadUnreadScreen}
        options={{title: 'Unread Forums'}}
      />
      <Stack.Screen
        name={ForumStackComponents.forumPostAlertwordScreen}
        component={ForumPostAlertwordScreen}
        options={{title: 'Alert Keyword'}}
      />
      {CommonScreens(Stack)}
    </Stack.Navigator>
  );
};
