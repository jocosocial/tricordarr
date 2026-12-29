import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {PerformerForm} from '#src/Components/Forms/Performer/PerformerForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {getPerformerFormValues, toPerformerUploadData} from '#src/Libraries/Performer/PerformerForm';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {usePerformerUpsertMutation} from '#src/Queries/Performer/PerformerMutations';
import {usePerformerQuery} from '#src/Queries/Performer/PerformerQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import type {PerformerData} from '#src/Structs/ControllerStructs';
import type {PerformerFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.performerEditScreen>;

export const PerformerEditScreen = (props: Props) => {
  return (
    <DisabledFeatureScreen
      feature={SwiftarrFeature.performers}
      urlPath={
        props.route.params.eventID
          ? `/performer/shadow/addtoevent/${props.route.params.eventID}`
          : '/performer/shadow/self'
      }>
      <PerformerEditLoader {...props} />
    </DisabledFeatureScreen>
  );
};

/**
 * Loads the performer being edited by ID, from the cache the performer screen filled.
 */
const PerformerEditLoader = (props: Props) => {
  const {data, error, refetch} = usePerformerQuery(props.route.params.performerID);
  return (
    <LoadGateView data={data} error={error} refetch={refetch} errorMessage={'Unable to load this performer.'}>
      {performerData => <PerformerEditScreenInner {...props} performerData={performerData} />}
    </LoadGateView>
  );
};

const PerformerEditScreenInner = ({navigation, route, performerData}: Props & {performerData: PerformerData}) => {
  const performerMutation = usePerformerUpsertMutation();

  /**
   * Awaits the mutation so Formik keeps the submit button disabled until the request settles.
   * Without an eventID the profile is saved via `/performer/self`, unattached to any event.
   */
  const onSubmit = async (values: PerformerFormValues) => {
    try {
      await performerMutation.mutateAsync({
        performerData: toPerformerUploadData(values, {
          performer: performerData,
          isOfficialPerformer: performerData.header.isOfficialPerformer,
        }),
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
          buttonText={'Save'}
          initialValues={getPerformerFormValues(performerData)}
        />
      </ScrollingContentView>
    </AppView>
  );
};
