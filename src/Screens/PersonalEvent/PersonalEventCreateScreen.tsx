import type {StackScreenProps} from '@react-navigation/stack';
import React, {useEffect, useState} from 'react';
import {Text} from 'react-native-paper';

import {PersonalEventForm} from '#src/Components/Forms/PersonalEventForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {InitialUsersGate} from '#src/Components/Views/Static/InitialUsersGate';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {FezType} from '#src/Enums/FezType';
import {useFezForm} from '#src/Hooks/Fez/useFezForm';
import {usePersonalEventOfflineSubmit} from '#src/Hooks/Fez/usePersonalEventOutbox';
import {useOutbox, useOutboxSessionID, usePendingContentEnabled} from '#src/Hooks/Outbox/useOutbox';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {PersonalEventCreateOutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import {OutboxStore} from '#src/Libraries/Outbox/OutboxStore';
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
          <PersonalEventOutboxScreenInner outboxID={outboxID} />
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
 * Reopens a private event that was queued or drafted and never sent. The item is read from the outbox on
 * this device, so the form opens without the server.
 */
const PersonalEventOutboxScreenInner = ({outboxID}: {outboxID: string}) => {
  const sessionID = useOutboxSessionID();
  const {items, loaded} = useOutbox();
  const item = items.find(candidate => candidate.id === outboxID && candidate.kind === 'personalEventCreate');
  // The item as it was when the form opened. Sending it removes it from the outbox a moment before the
  // screen is replaced, and the form must not fall back to "no longer waiting" in between.
  const [opened, setOpened] = useState(item);
  if (!opened && item) {
    setOpened(item);
  }

  useEffect(() => {
    if (!sessionID) {
      return undefined;
    }
    OutboxStore.setEditing(sessionID, outboxID, true);
    return () => OutboxStore.setEditing(sessionID, outboxID, false);
  }, [sessionID, outboxID]);

  if (!loaded) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }
  if (!opened) {
    return <PersonalEventOutboxMessageView message={'This event is no longer waiting. It was sent or discarded.'} />;
  }
  if (opened.state === 'sending' || opened.outcomeUnknown) {
    return (
      <PersonalEventOutboxMessageView
        message={
          'This event is being sent and cannot be changed until the server answers. Once it is sent you can edit it like any other event.'
        }
      />
    );
  }
  return <PersonalEventOutboxForm item={opened} />;
};

/**
 * The form for an unsent private event, prefilled from its outbox item.
 */
const PersonalEventOutboxForm = ({item}: {item: PersonalEventCreateOutboxItem}) => {
  const {getInitialValuesFromContent} = useFezForm();
  // Built once: Formik reads its initial values on mount only, and `new Date()` fallbacks must not shift.
  const [initialValues] = useState(() => getInitialValuesFromContent(item.body, item.users));
  return <PersonalEventCreateForm initialValues={initialValues} outboxID={item.id} />;
};

/**
 * A screen-sized explanation shown in place of the form when an outbox item cannot be edited.
 */
const PersonalEventOutboxMessageView = ({message}: {message: string}) => (
  <AppView>
    <ScrollingContentView isStack={true}>
      <PaddedContentView padTop={true}>
        <Text>{message}</Text>
      </PaddedContentView>
    </ScrollingContentView>
  </AppView>
);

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
  const onOfflineSubmit = usePersonalEventOfflineSubmit(outboxID);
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
      onOfflineSubmit={pendingContentEnabled ? onOfflineSubmit : undefined}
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
