import type {RouteProp} from '@react-navigation/native';
import React from 'react';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {renderMaintenanceLayout} from '#src/Navigation/MaintenanceLayout';
import {createSidePaneStackNavigator} from '#src/Navigation/Split/SplitStackNavigator';
import {CommonScreens} from '#src/Navigation/Stacks/Common/CommonScreens';
import {LfgStackComponents, type LfgStackParamList} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import {LfgListScreen} from '#src/Screens/LFG/LfgListScreen';
import {LfgSearchScreen} from '#src/Screens/LFG/LfgSearchScreen';

const Stack = createSidePaneStackNavigator<LfgStackParamList>();

/** The LFG tab. On a tablet what is opened from the list shows in a pane beside it. */
export const LfgStackNavigator = () => {
  const {screenOptions} = useStyles();

  return (
    <Stack.Navigator
      initialRouteName={LfgStackComponents.lfgListScreen}
      screenLayout={renderMaintenanceLayout}
      screenOptions={{...screenOptions, headerShown: true}}>
      <Stack.Screen
        name={LfgStackComponents.lfgListScreen}
        component={LfgListScreen}
        initialParams={{endpoint: 'all'}}
        options={({route}: {route: RouteProp<LfgStackParamList, 'LfgListScreen'>}) => ({
          // The title doesn't follow the Joined/Owned filter; only the separate Former list is named.
          title: route.params?.endpoint === 'former' ? 'Former Groups' : 'Groups',
        })}
      />
      <Stack.Screen
        name={LfgStackComponents.lfgSearchScreen}
        component={LfgSearchScreen}
        options={{title: 'Search LFGs'}}
      />
      {CommonScreens(Stack)}
    </Stack.Navigator>
  );
};
