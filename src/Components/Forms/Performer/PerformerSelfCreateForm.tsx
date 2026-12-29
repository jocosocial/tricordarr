import React from 'react';

import {PerformerForm} from '#src/Components/Forms/Performer/PerformerForm';
import {getPerformerFormValues, toPerformerUploadData} from '#src/Libraries/Performer/PerformerForm';
import {usePerformerUpsertMutation} from '#src/Queries/Performer/PerformerMutations';
import type {PerformerFormValues} from '#src/Types/FormValues';

interface PerformerSelfCreateFormProps {
  /** The event to attach the profile to. Without one it is saved unattached. */
  eventID?: string;
  onCreated: () => void;
}

/** The form that creates the user's own performer profile. */
export const PerformerSelfCreateForm = ({eventID, onCreated}: PerformerSelfCreateFormProps) => {
  const performerMutation = usePerformerUpsertMutation();

  /** Awaits the mutation so Formik keeps the submit button disabled until the request settles. */
  const onSubmit = async (values: PerformerFormValues) => {
    try {
      await performerMutation.mutateAsync({
        performerData: toPerformerUploadData(values, {isOfficialPerformer: false}),
        eventID,
      });
      onCreated();
    } catch {
      // useTokenAuthMutation surfaces the error in a snackbar.
    }
  };

  return (
    <PerformerForm
      variant={'self'}
      onSubmit={onSubmit}
      buttonText={'Create'}
      initialValues={getPerformerFormValues()}
    />
  );
};
