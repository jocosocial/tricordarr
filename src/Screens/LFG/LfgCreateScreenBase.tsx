import React from 'react';

import {LfgForm} from '#src/Components/Forms/LfgForm';
import {FezType} from '#src/Enums/FezType';
import {useFezForm} from '#src/Hooks/Fez/useFezForm';
import {useScrollToTopIntent} from '#src/Hooks/List/useScrollToTopIntent';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {LfgStackComponents} from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import {FezCreateScreenBase} from '#src/Screens/Fez/FezCreateScreenBase';
import type {UserHeader} from '#src/Structs/ControllerStructs';

interface Props {
  title?: string;
  info?: string;
  location?: string;
  fezType?: FezType;
  duration?: number;
  minCapacity?: number;
  maxCapacity?: number;
  cruiseDay?: number;
  initialUserHeaders?: UserHeader[];
}

/**
 * The LFG form and its submit handling, shared by the screens that create an LFG.
 */
export const LfgCreateScreenBase = ({
  title = '',
  info = '',
  location = '',
  fezType = FezType.activity,
  duration = 30,
  minCapacity = 2,
  maxCapacity = 2,
  cruiseDay,
  initialUserHeaders = [],
}: Props) => {
  const openPath = useOpenPath();
  const {getInitialValues} = useFezForm();
  const dispatchScrollToTop = useScrollToTopIntent();
  const initialValues = getInitialValues({
    title,
    info,
    location,
    fezType,
    duration,
    minCapacity,
    maxCapacity,
    cruiseDay,
    initialUsers: initialUserHeaders,
  });

  return (
    <FezCreateScreenBase
      initialValues={initialValues}
      buildFezContentData={(values, startTime, endTime) => ({
        fezType: values.fezType,
        title: values.title,
        info: values.info,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        location: values.location,
        minCapacity: Number(values.minCapacity),
        maxCapacity: Number(values.maxCapacity),
        initialUsers: values.initialUsers.map(u => u.userID),
      })}
      onSuccess={response => {
        dispatchScrollToTop(LfgStackComponents.lfgListScreen);
        openPath(AppPaths.lfg(response.fezID), {mode: 'replace'});
      }}
      helpScreen={CommonStackComponents.lfgCreateHelpScreen}
      renderForm={({onSubmit, initialValues: formInitialValues}) => (
        <LfgForm onSubmit={onSubmit} initialValues={formInitialValues} />
      )}
    />
  );
};
