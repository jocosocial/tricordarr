import {Formik, type FormikHelpers} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {BoardgameAgePickerField} from '#src/Components/Forms/Fields/Boardgames/BoardgameAgePickerField';
import {BoardgameComplexityPickerField} from '#src/Components/Forms/Fields/Boardgames/BoardgameComplexityPickerField';
import {BoardgameDurationPickerField} from '#src/Components/Forms/Fields/Boardgames/BoardgameDurationPickerField';
import {BoardgameNumPlayersPickerField} from '#src/Components/Forms/Fields/Boardgames/BoardgameNumPlayersPickerField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {IntegerValidation} from '#src/Libraries/ValidationSchema';
import type {BoardgameRecommendationData} from '#src/Structs/ControllerStructs';

interface PersonalEventFormProps {
  onSubmit: (values: BoardgameRecommendationData, helpers: FormikHelpers<BoardgameRecommendationData>) => void;
  initialValues: BoardgameRecommendationData;
  buttonText?: string;
}

const validationSchema = Yup.object().shape({
  numPlayers: IntegerValidation,
  timeToPlay: IntegerValidation,
  maxAge: IntegerValidation,
  complexity: IntegerValidation,
});

export const BoardgameRecommendationForm = ({
  onSubmit,
  initialValues,
  buttonText = 'Recommend Games',
}: PersonalEventFormProps) => {
  return (
    <Formik initialValues={initialValues} onSubmit={onSubmit} validationSchema={validationSchema}>
      {({handleSubmit, values, isSubmitting, isValid}) => (
        <GroupedFormView>
          <FormSection>
            <BoardgameNumPlayersPickerField value={values.numPlayers} />
            <BoardgameAgePickerField value={values.maxAge} />
            <BoardgameDurationPickerField value={values.timeToPlay} />
            <BoardgameComplexityPickerField value={values.complexity} />
          </FormSection>
          <FormView>
            <PrimaryActionButton
              disabled={isSubmitting || !isValid}
              isLoading={isSubmitting}
              onPress={handleSubmit}
              buttonText={buttonText}
              testID={'boardgameRecommend-button'}
            />
          </FormView>
        </GroupedFormView>
      )}
    </Formik>
  );
};
