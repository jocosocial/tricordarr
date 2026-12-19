import React from 'react';

import {BaseFAB} from '#src/Components/Buttons/FloatingActionButtons/BaseFAB';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';

interface DayPlannerFABProps {
  selectedDay?: number;
}

export const DayPlannerFAB = ({selectedDay}: DayPlannerFABProps) => {
  const openPath = useOpenPath();

  return (
    <BaseFAB
      icon={AppIcons.dayPlanner}
      label={'Day Planner'}
      showLabel={true}
      onPress={() => openPath(AppPaths.scheduleDayPlanner({cruiseDay: selectedDay}))}
      testID={'dayPlanner-fab'}
    />
  );
};
