import {Formik, type FormikHelpers} from 'formik';
import React from 'react';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import type {ReportData} from '#src/Structs/ControllerStructs';

interface ReportContentFormProps {
  onSubmit: (values: ReportData, formikBag: FormikHelpers<ReportData>) => void;
}

const initialValues: ReportData = {
  message: '',
};

// https://formik.org/docs/guides/react-native
export const ReportContentForm = ({onSubmit}: ReportContentFormProps) => {
  const {theme} = useAppTheme();

  return (
    <Formik enableReinitialize={true} initialValues={initialValues} onSubmit={onSubmit}>
      {({handleSubmit, isSubmitting}) => (
        <GroupedFormView>
          <DirtyDetectionField />
          <FormSection title={'Report'}>
            <TextField
              name={'message'}
              testID={'reportMessage-input'}
              label={'Additional Information'}
              multiline={true}
              numberOfLines={3}
              autoCapitalize={'sentences'}
            />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              buttonColor={theme.colors.twitarrNegativeButton}
              buttonText={'Send Report'}
              onPress={handleSubmit}
              isLoading={isSubmitting}
              disabled={isSubmitting}
              testID={'reportSubmit-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
