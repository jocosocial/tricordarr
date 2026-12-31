import {Formik} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {SliderField} from '#src/Components/Forms/Fields/SliderField';
import {FormSection} from '#src/Components/Forms/FormSection';
import type {QuerySettingsFormValues} from '#src/Types/FormValues';

interface QuerySettingsFormProps {
  initialValues: QuerySettingsFormValues;
  onSubmit: (values: QuerySettingsFormValues) => void;
}

const validationSchema = Yup.object().shape({
  defaultPageSize: Yup.number().required(),
  cacheTimeDays: Yup.number().required(),
  retry: Yup.number().required(),
  staleTimeMinutes: Yup.number().required(),
  disruptionThreshold: Yup.number().required(),
  imageStaleTimeDays: Yup.number().required(),
  mutationTimeoutSeconds: Yup.number().required(),
});

export const QuerySettingsForm = (props: QuerySettingsFormProps) => {
  return (
    <Formik initialValues={props.initialValues} onSubmit={() => {}} validationSchema={validationSchema}>
      {({values}) => (
        <FormSection title={'Tuning'}>
          <SliderField
            value={values.defaultPageSize}
            maximumValue={50}
            minimumValue={5}
            step={5}
            label={'Page Size'}
            name={'defaultPageSize'}
            testID={'queryPageSize-slider'}
            helperText={'Number of results in each page of paginated responses.'}
            onSlidingComplete={() => props.onSubmit(values)}
          />
          <SliderField
            value={values.retry}
            maximumValue={5}
            minimumValue={0}
            step={1}
            label={'Retries'}
            name={'retry'}
            testID={'queryRetry-slider'}
            helperText={'Number of retry attempts to make if a query fails. Client errors (4XX) are never retried.'}
            onSlidingComplete={() => props.onSubmit(values)}
          />
          <SliderField
            value={values.disruptionThreshold}
            maximumValue={100}
            minimumValue={1}
            step={1}
            label={'Disruption Threshold'}
            name={'disruptionThreshold'}
            testID={'queryDisruptionThreshold-slider'}
            helperText={
              'Number of failed query attempts before the server is considered disrupted, disabling future automatic queries. Client errors (4XX) do not count.'
            }
            onSlidingComplete={() => props.onSubmit(values)}
          />
          <SliderField
            value={values.staleTimeMinutes}
            maximumValue={10}
            minimumValue={0}
            step={1}
            label={'Stale Time'}
            name={'staleTimeMinutes'}
            testID={'queryStaleTime-slider'}
            helperText={'Amount of time for query response data to be considered fresh before automatically refreshed.'}
            unit={'minute'}
            onSlidingComplete={() => props.onSubmit(values)}
          />
          <SliderField
            value={values.cacheTimeDays}
            maximumValue={30}
            minimumValue={0}
            step={1}
            label={'Cache Time'}
            name={'cacheTimeDays'}
            testID={'queryCacheTime-slider'}
            helperText={'Amount of time for query response data to be cached.'}
            unit={'day'}
            onSlidingComplete={() => props.onSubmit(values)}
          />
          <SliderField
            value={values.imageStaleTimeDays}
            maximumValue={30}
            minimumValue={1}
            step={1}
            label={'Image Stale Time'}
            name={'imageStaleTimeDays'}
            testID={'queryImageStaleTime-slider'}
            helperText={'Amount of time for image response data to be considered fresh before automatically refreshed.'}
            unit={'day'}
            onSlidingComplete={() => props.onSubmit(values)}
          />
          <SliderField
            value={values.mutationTimeoutSeconds}
            maximumValue={60}
            minimumValue={10}
            step={5}
            label={'Mutation Timeout'}
            name={'mutationTimeoutSeconds'}
            testID={'queryMutationTimeout-slider'}
            helperText={'Amount of time to wait for a write request (post, edit, delete) to complete before giving up.'}
            unit={'second'}
            onSlidingComplete={() => props.onSubmit(values)}
          />
        </FormSection>
      )}
    </Formik>
  );
};
