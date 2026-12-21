import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormView} from '#src/Components/Forms/FormView';
import {HelperText} from '#src/Components/Text/HelperText';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import type {AdminLocationFormValues} from '#src/Types/FormValues';

interface AdminLocationFormProps {
  initialValues: AdminLocationFormValues;
  onSubmit: (values: AdminLocationFormValues, helpers: FormikHelpers<AdminLocationFormValues>) => Promise<void>;
  buttonText: string;
  /** True for a location that came from Sched, whose name and address the server won't change. */
  fromSched?: boolean;
  /** Shows a Delete button when given, for an existing location. */
  onDelete?: () => void;
  isDeleting?: boolean;
}

const validationSchema = Yup.object().shape({
  name: Yup.string().trim().required('Name is required'),
});

/**
 * Form for adding or editing a location. A Sched location can only be hidden or shown, so its name and address
 * are read-only.
 */
export const AdminLocationForm = ({
  initialValues,
  onSubmit,
  buttonText,
  fromSched = false,
  onDelete,
  isDeleting = false,
}: AdminLocationFormProps) => {
  const {theme} = useAppTheme();
  return (
    <Formik
      initialValues={initialValues}
      onSubmit={onSubmit}
      validationSchema={validationSchema}
      enableReinitialize={true}>
      {({handleSubmit, isSubmitting, isValid, dirty}) => (
        <FormView>
          <DirtyDetectionField />
          <TextField name={'name'} testID={'locationName-input'} label={'Name'} disabled={fromSched} />
          <TextField
            name={'address'}
            testID={'locationAddress-input'}
            label={'Address'}
            infoText={'Where it is, such as Deck 2, Aft. Can be blank.'}
            disabled={fromSched}
          />
          {fromSched && (
            <HelperText type={'info'} padding={'none'}>
              This location came from Sched, so its name and address can't be changed. You can hide it instead.
            </HelperText>
          )}
          <BooleanField
            name={'isHidden'}
            testID={'locationHidden-switch'}
            label={'Hidden'}
            helperText={'Hidden locations are left out of suggestions and the schedule venue filter.'}
          />
          <PrimaryActionButton
            testID={'locationSave-button'}
            buttonText={buttonText}
            onPress={handleSubmit}
            disabled={!isValid || !dirty || isSubmitting || isDeleting}
            isLoading={isSubmitting}
          />
          {onDelete && (
            <PrimaryActionButton
              testID={'locationDelete-button'}
              buttonColor={theme.colors.twitarrNegativeButton}
              textColor={theme.colors.onTwitarrNegativeButton}
              buttonText={'Delete'}
              onPress={onDelete}
              disabled={isDeleting || isSubmitting}
              isLoading={isDeleting}
            />
          )}
        </FormView>
      )}
    </Formik>
  );
};
