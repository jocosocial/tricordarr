import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {PerformerForm} from '#src/Components/Forms/Performer/PerformerForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {getPerformerFormValues, toPerformerUploadData} from '#src/Libraries/Performer/PerformerForm';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {usePerformerUpsertMutation} from '#src/Queries/Performer/PerformerMutations';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import type {PerformerFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.performerCreateScreen>;

export const PerformerCreateScreen = (props: Props) => {
  return (
    <DisabledFeatureScreen
      feature={SwiftarrFeature.performers}
      urlPath={
        props.route.params.eventID
          ? `/performer/shadow/addtoevent/${props.route.params.eventID}`
          : '/performer/shadow/self'
      }>
      <PerformerCreateScreenInner {...props} />
    </DisabledFeatureScreen>
  );
};

const PerformerCreateScreenInner = ({route, navigation}: Props) => {
  const performerMutation = usePerformerUpsertMutation();

  /**
   * Awaits the mutation so Formik keeps the submit button disabled until the request settles.
   * Without an eventID the profile is saved via `/performer/self`, unattached to any event.
   */
  const onSubmit = async (values: PerformerFormValues) => {
    try {
      await performerMutation.mutateAsync({
        performerData: toPerformerUploadData(values, {isOfficialPerformer: false}),
        eventID: route.params.eventID,
      });
      navigation.goBack();
    } catch {
      // useTokenAuthMutation surfaces the error in a snackbar.
    }
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <PerformerForm
          variant={'self'}
          onSubmit={onSubmit}
          buttonText={'Create'}
          initialValues={getPerformerFormValues()}
        />
      </ScrollingContentView>
    </AppView>
  );
};
