import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import {Text} from 'react-native-paper';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {GroupContentRow} from '#src/Components/Lists/RowGroup';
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
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection>
            <TextField name={'name'} testID={'locationName-input'} label={'Name'} disabled={fromSched} />
            <TextField
              name={'address'}
              testID={'locationAddress-input'}
              label={'Address'}
              infoText={'Where it is, such as Deck 2, Aft. Can be blank.'}
              disabled={fromSched}
            />
            {fromSched && (
              <GroupContentRow>
                <Text>
                  This location came from Sched, so its name and address can't be changed. You can hide it instead.
                </Text>
              </GroupContentRow>
            )}
            <BooleanField
              name={'isHidden'}
              testID={'locationHidden-switch'}
              label={'Hidden'}
              helperText={'Hidden locations are left out of suggestions and the schedule venue filter.'}
            />
          </FormSection>
          <FormView>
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
        </GroupedFormView>
      )}
    </Formik>
  );
};
