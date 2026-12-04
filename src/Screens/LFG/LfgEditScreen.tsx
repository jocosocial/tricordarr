import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {LfgForm} from '#src/Components/Forms/LfgForm';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import {FezEditScreenBase} from '#src/Screens/Fez/FezEditScreenBase';

type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.lfgEditScreen>;

export const LfgEditScreen = (props: Props) => {
  return (
    <PreRegistrationScreen helpScreen={CommonStackComponents.lfgHelpScreen} allowed={true}>
      <DisabledFeatureScreen
        feature={SwiftarrFeature.friendlyfez}
        urlPath={`/lfg/${props.route.params.fez.fezID}/update`}>
        <FezEditScreenBase
          fez={props.route.params.fez}
          intent={props.route.params.intent}
          helpScreen={CommonStackComponents.lfgHelpScreen}
          renderForm={({onSubmit, initialValues}) => (
            <LfgForm onSubmit={onSubmit} initialValues={initialValues} buttonText={'Save'} />
          )}
        />
      </DisabledFeatureScreen>
    </PreRegistrationScreen>
  );
};
