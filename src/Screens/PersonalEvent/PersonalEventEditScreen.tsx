import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {PersonalEventForm} from '#src/Components/Forms/PersonalEventForm';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {FezType} from '#src/Enums/FezType';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {FezEditScreenBase} from '#src/Screens/Fez/FezEditScreenBase';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.personalEventEditScreen>;

export const PersonalEventEditScreen = (props: Props) => {
  const {currentUserID} = useSession();
  return (
    <PreRegistrationScreen helpPath={AppPaths.personalEventHelp()} allowed={true}>
      <DisabledFeatureScreen
        feature={SwiftarrFeature.personalevents}
        urlPath={`/privateevent/${props.route.params.fezID}/update`}>
        <FezEditScreenBase
          fezID={props.route.params.fezID}
          intent={props.route.params.intent}
          helpPath={AppPaths.personalEventHelp()}
          screenTitle={'Edit Private Event'}
          renderForm={({fez, onSubmit, initialValues}) => {
            const isOwner = fez.owner.userID === currentUserID;
            return (
              <PersonalEventForm
                onSubmit={onSubmit}
                initialValues={initialValues}
                create={false}
                startTimeZoneID={fez.timeZoneID}
                // Only the owner may change visibility. Moderators reach this screen too, but the server
                // refuses a visibility change from anyone but the owner. On a personalEvent, making it
                // unlisted is a one-way conversion into a privateEvent.
                showVisibility={isOwner}
                // Adding participants to a personalEvent converts it into a privateEvent. An existing
                // privateEvent manages its participants from the participation screen instead. In
                // pre-registration mode the form shows the field disabled.
                showParticipants={isOwner && fez.fezType === FezType.personalEvent}
              />
            );
          }}
        />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};
