import React from 'react';

import {useStyles} from '#src/Context/Contexts/StyleContext';
import {renderMaintenanceLayout} from '#src/Navigation/MaintenanceLayout';
import {createSidePaneStackNavigator} from '#src/Navigation/Split/SplitStackNavigator';
import {CommonScreens} from '#src/Navigation/Stacks/Common/CommonScreens';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {ScheduleStackParamList} from '#src/Navigation/Stacks/Schedule/ScheduleStackComponents';

const Stack = createSidePaneStackNavigator<ScheduleStackParamList>();

/** The Schedule tab. On a tablet what is opened from the schedule shows in a pane beside it. */
export const ScheduleStackNavigator = () => {
  const {screenOptions} = useStyles();

  return (
    <Stack.Navigator
      initialRouteName={CommonStackComponents.scheduleDayScreen}
      screenLayout={renderMaintenanceLayout}
      screenOptions={{...screenOptions, headerShown: true}}>
      {CommonScreens(Stack)}
    </Stack.Navigator>
  );
};
