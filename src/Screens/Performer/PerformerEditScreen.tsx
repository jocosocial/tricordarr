import type {StackScreenProps} from '@react-navigation/stack';
import React from 'react';

import {ShadowPerformerForm} from '#src/Components/Forms/Performer/ShadowPerformerForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadGateView} from '#src/Components/Views/Static/LoadGateView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {usePerformerUpsertMutation} from '#src/Queries/Performer/PerformerMutations';
import {usePerformerQuery} from '#src/Queries/Performer/PerformerQueries';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import type {PerformerData, PerformerUploadData} from '#src/Structs/ControllerStructs';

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
  const onSubmit = async (values: PerformerUploadData) => {
    try {
      await performerMutation.mutateAsync({
        performerData: values,
        eventID: route.params.eventID,
      });
      navigation.goBack();
    } catch {
      // useTokenAuthMutation surfaces the error in a snackbar.
    }
  };

  const initialValues: PerformerUploadData = {
    ...performerData,
    name: performerData.header.name,
    photo: {
      filename: performerData.header.photo,
    },
    isOfficialPerformer: performerData.header.isOfficialPerformer,
    eventUIDs: performerData.events.map(e => e.eventID),
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <ShadowPerformerForm onSubmit={onSubmit} initialValues={initialValues} buttonText={'Save'} />
      </ScrollingContentView>
    </AppView>
  );
};
