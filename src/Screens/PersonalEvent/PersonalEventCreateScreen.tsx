import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {PersonalEventForm} from '#src/Components/Forms/PersonalEventForm';
import {InitialUsersGate} from '#src/Components/Views/Static/InitialUsersGate';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {FezType} from '#src/Enums/FezType';
import {useFezForm} from '#src/Hooks/Fez/useFezForm';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {FezCreateScreenBase} from '#src/Screens/Fez/FezCreateScreenBase';
import type {UserHeader} from '#src/Structs/ControllerStructs';

export const PersonalEventCreateScreen = (props: Props) => {
  const {preRegistrationMode} = usePreRegistration();
  // Pre-registration users can't add other users.
  const initialUserIDs = preRegistrationMode ? undefined : props.route.params?.initialUserIDs;
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.personalEventHelpScreen} allowed={true}>
      <DisabledFeatureScreen feature={SwiftarrFeature.personalevents} urlPath={'/privateevent/create'}>
        <InitialUsersGate userIDs={initialUserIDs}>
          {initialUsers => <PersonalEventCreateScreenInner {...props} initialUsers={initialUsers} />}
        </InitialUsersGate>
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.personalEventCreateScreen>;

const PersonalEventCreateScreenInner = ({route, initialUsers}: Props & {initialUsers: UserHeader[]}) => {
  const openPath = useOpenPath();
  const {getInitialValues, personalEventRequiresPrivate} = useFezForm();
  const initialValues = getInitialValues({
    cruiseDay: route.params?.cruiseDay,
    fezType: FezType.personalEvent,
    duration: '30',
    minCapacity: '0',
    maxCapacity: '0',
    initialUsers,
  });

  return (
    <FezCreateScreenBase
      initialValues={initialValues}
      buildFezContentData={(values, startTime, endTime) => ({
        title: values.title,
        info: values.info,
        startTime: startTime.toISOString(),
        endTime: endTime.toISOString(),
        location: values.location,
        minCapacity: 0,
        maxCapacity: 0,
        initialUsers: values.initialUsers.map(u => u.userID),
        visibility: values.visibility,
        // An unlisted event must be a privateEvent: the server rejects any visibility other than
        // the type default on a personalEvent, and only a privateEvent can be self-joined by link.
        fezType: personalEventRequiresPrivate(values) ? FezType.privateEvent : FezType.personalEvent,
      })}
      onSuccess={response => {
        openPath(AppPaths.personalEvent(response.fezID), {mode: 'replace'});
      }}
      helpScreen={CommonStackComponents.personalEventHelpScreen}
      renderForm={({onSubmit, initialValues: formInitialValues}) => (
        <PersonalEventForm initialValues={formInitialValues} onSubmit={onSubmit} />
      )}
    />
  );
};
