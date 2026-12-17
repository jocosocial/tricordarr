import React, {useState} from 'react';

import {LfgForm} from '#src/Components/Forms/LfgForm';
import {FezType} from '#src/Enums/FezType';
import {useFezForm} from '#src/Hooks/Fez/useFezForm';
import {useFezOfflineSubmit} from '#src/Hooks/Fez/useFezOutbox';
import {usePendingContentEnabled} from '#src/Hooks/Outbox/useOutbox';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {FezCreateOutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import {requestScrollToTop} from '#src/Libraries/ScrollToTop';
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
  /** An unsent LFG to reopen. Its content replaces the other prefill props. */
  outboxItem?: FezCreateOutboxItem;
}

/**
 * The LFG form and its submit handling, shared by the screens that create an LFG. When the server cannot be
 * reached the LFG can be queued or kept as a draft instead of being lost.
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
  outboxItem,
}: Props) => {
  const openPath = useOpenPath();
  const {getInitialValues, getInitialValuesFromContent} = useFezForm();
  const pendingContentEnabled = usePendingContentEnabled();
  const offlineSubmit = useFezOfflineSubmit('LFG', outboxItem?.id);
  // Built once: Formik reads its initial values on mount only, and `new Date()` fallbacks must not shift.
  const [outboxValues] = useState(() =>
    outboxItem ? getInitialValuesFromContent(outboxItem.body, outboxItem.users) : undefined,
  );
  const prefillValues = getInitialValues({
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
  const initialValues = outboxValues ?? prefillValues;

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
        requestScrollToTop(LfgStackComponents.lfgListScreen);
        openPath(AppPaths.lfg(response.fezID), {mode: 'replace'});
      }}
      onOfflineSubmit={
        pendingContentEnabled
          ? ({fezContentData, values, attempted}) =>
              offlineSubmit({fezContentData, users: values.initialUsers, attempted})
          : undefined
      }
      outboxID={outboxItem?.id}
      helpPath={AppPaths.lfgCreateHelp()}
      renderForm={({onSubmit, initialValues: formInitialValues}) => (
        <LfgForm onSubmit={onSubmit} initialValues={formInitialValues} allowPristineSubmit={outboxItem !== undefined} />
      )}
    />
  );
};
