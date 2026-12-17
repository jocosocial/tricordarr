import type {StackScreenProps} from '@react-navigation/stack';
import React, {useState} from 'react';

import {PersonalEventForm} from '#src/Components/Forms/PersonalEventForm';
import {FezOutboxEditGate} from '#src/Components/Views/Static/FezOutboxEditGate';
import {InitialUsersGate} from '#src/Components/Views/Static/InitialUsersGate';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {FezType} from '#src/Enums/FezType';
import {useFezForm} from '#src/Hooks/Fez/useFezForm';
import {useFezOfflineSubmit} from '#src/Hooks/Fez/useFezOutbox';
import {usePendingContentEnabled} from '#src/Hooks/Outbox/useOutbox';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {FezCreateOutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {FezCreateScreenBase} from '#src/Screens/Fez/FezCreateScreenBase';
import type {UserHeader} from '#src/Structs/ControllerStructs';
import type {FezFormValues} from '#src/Types/FormValues';

export const PersonalEventCreateScreen = (props: Props) => {
  const {preRegistrationMode} = usePreRegistration();
  // Pre-registration users can't add other users.
  const initialUserIDs = preRegistrationMode ? undefined : props.route.params?.initialUserIDs;
  const outboxID = props.route.params?.outboxID;
  return (
    <PreRegistrationScreen helpPath={AppPaths.personalEventHelp()} allowed={true}>
      <DisabledFeatureScreen feature={SwiftarrFeature.personalevents} urlPath={'/privateevent/create'}>
        {outboxID ? (
          <FezOutboxEditGate outboxID={outboxID}>{item => <PersonalEventOutboxForm item={item} />}</FezOutboxEditGate>
        ) : (
          <InitialUsersGate userIDs={initialUserIDs}>
            {initialUsers => <PersonalEventCreateScreenInner {...props} initialUsers={initialUsers} />}
          </InitialUsersGate>
        )}
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.personalEventCreateScreen>;

/**
 * The form for a new private event, prefilled from the route.
 */
const PersonalEventCreateScreenInner = ({route, initialUsers}: Props & {initialUsers: UserHeader[]}) => {
  const {getInitialValues} = useFezForm();
  const initialValues = getInitialValues({
    cruiseDay: route.params?.cruiseDay,
    fezType: FezType.personalEvent,
    duration: '30',
    minCapacity: '0',
    maxCapacity: '0',
    initialUsers,
  });

  return <PersonalEventCreateForm initialValues={initialValues} />;
};

/**
 * The form for an unsent private event, prefilled from its outbox item.
 */
const PersonalEventOutboxForm = ({item}: {item: FezCreateOutboxItem}) => {
  const {getInitialValuesFromContent} = useFezForm();
  // Built once: Formik reads its initial values on mount only, and `new Date()` fallbacks must not shift.
  const [initialValues] = useState(() => getInitialValuesFromContent(item.body, item.users));
  return <PersonalEventCreateForm initialValues={initialValues} outboxID={item.id} />;
};

interface PersonalEventCreateFormProps {
  initialValues: FezFormValues;
  /** The outbox item the form was opened from, if any. */
  outboxID?: string;
}

/**
 * The private event form wired to the create request. When the server cannot be reached the event can be
 * queued or kept as a draft instead of being lost.
 */
const PersonalEventCreateForm = ({initialValues, outboxID}: PersonalEventCreateFormProps) => {
  const openPath = useOpenPath();
  const {personalEventRequiresPrivate} = useFezForm();
  const offlineSubmit = useFezOfflineSubmit('event', outboxID);
  // With pending content switched off the form behaves as it did before the outbox: a failed save is an error.
  const pendingContentEnabled = usePendingContentEnabled();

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
      onOfflineSubmit={
        pendingContentEnabled
          ? ({fezContentData, values, attempted}) =>
              offlineSubmit({fezContentData, users: values.initialUsers, attempted})
          : undefined
      }
      outboxID={outboxID}
      helpPath={AppPaths.personalEventHelp()}
      renderForm={({onSubmit, initialValues: formInitialValues}) => (
        <PersonalEventForm
          initialValues={formInitialValues}
          onSubmit={onSubmit}
          allowPristineSubmit={outboxID !== undefined}
        />
      )}
    />
  );
};
