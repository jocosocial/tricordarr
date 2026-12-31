import {Formik} from 'formik';
import React from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {DatePickerField} from '#src/Components/Forms/Fields/DatePickerField';
import {DurationPickerField} from '#src/Components/Forms/Fields/DurationPickerField';
import {PersonField} from '#src/Components/Forms/Fields/PersonField';
import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import {SecureTextField} from '#src/Components/Forms/Fields/SecureTextField';
import {SliderField} from '#src/Components/Forms/Fields/SliderField';
import {StringChipsField} from '#src/Components/Forms/Fields/StringChipsField';
import {SuggestedTextField} from '#src/Components/Forms/Fields/SuggestedTextField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {TimePickerField} from '#src/Components/Forms/Fields/TimePickerField';
import {UserChipsField} from '#src/Components/Forms/Fields/UserChipsField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import type {UserHeader} from '#src/Structs/ControllerStructs';

const initialValues = {
  text: '',
  notes: '',
  password: '',
  count: '4',
  person: '',
  place: '',
  choice: 'one',
  date: new Date(),
  time: {hours: 19, minutes: 30},
  duration: '60',
  people: [] as UserHeader[],
  words: ['karaoke'],
  enabled: false,
  amount: 3,
  invalid: 'Not a number',
  invalidCount: 'x',
  invalidChoice: 'one',
  disabled: 'Cannot be changed',
};

const validationSchema = Yup.object().shape({
  invalid: Yup.number().typeError('Must be a number.'),
  invalidCount: Yup.number().typeError('Must be a number.'),
  invalidChoice: Yup.string().notOneOf(['one'], 'Choose something else.'),
});

const choices = ['one', 'two', 'three'];

const getChoiceTitle = (value?: string) => value ?? 'None';

/**
 * Developer reference that renders the kinds of form row, and the states a row can be in, as a single place to check
 * them after a layout change.
 */
export const FormGalleryScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <Formik
          initialValues={initialValues}
          validationSchema={validationSchema}
          validateOnMount={true}
          onSubmit={() => {}}>
          {({values}) => (
            <GroupedFormView>
              <FormSection title={'Text'}>
                <TextField name={'text'} testID={'galleryText-input'} label={'Text'} placeholder={'Placeholder'} />
                <TextField
                  name={'notes'}
                  testID={'galleryNotes-input'}
                  label={'Multiline'}
                  multiline={true}
                  numberOfLines={3}
                  infoText={'Help text under the value.'}
                />
                <SecureTextField name={'password'} testID={'galleryPassword-input'} label={'Password'} />
                <SuggestedTextField
                  name={'place'}
                  testID={'galleryPlace-input'}
                  label={'With Suggestions'}
                  suggestions={choices}
                />
                <PersonField
                  name={'person'}
                  testID={'galleryPerson-input'}
                  label={'Person'}
                  helperText={'Type @ to pick an account.'}
                />
                <TextField
                  name={'count'}
                  testID={'galleryCount-input'}
                  label={'Short Number'}
                  keyboardType={'number-pad'}
                  inline={true}
                />
              </FormSection>
              <FormSection title={'Values'}>
                <PickerField
                  name={'choice'}
                  testID={'galleryChoice-picker'}
                  label={'Picker'}
                  value={values.choice}
                  choices={choices}
                  getTitle={getChoiceTitle}
                />
                <DatePickerField name={'date'} testID={'galleryDate-button'} />
                <TimePickerField
                  name={'time'}
                  testID={'galleryTime-button'}
                  helperText={'Help text under the label.'}
                  noticeText={'A notice under the row.'}
                />
                <DurationPickerField
                  name={'duration'}
                  testID={'galleryDuration-button'}
                  label={'Duration'}
                  value={values.duration}
                />
                <BooleanField
                  name={'enabled'}
                  testID={'galleryEnabled-switch'}
                  label={'Switch'}
                  helperText={'Only the switch is tappable; the label and this helper text are not.'}
                />
                <SliderField
                  name={'amount'}
                  testID={'galleryAmount-slider'}
                  label={'Slider'}
                  value={values.amount}
                  minimumValue={0}
                  maximumValue={10}
                  step={1}
                  unit={'item'}
                  helperText={'A slider with helper text.'}
                />
              </FormSection>
              <FormSection title={'Lists'}>
                <UserChipsField name={'people'} testID={'galleryPeople-input'} label={'People'} />
                <StringChipsField
                  name={'words'}
                  testID={'galleryWords-input'}
                  label={'Words'}
                  inputLabel={'Add a word'}
                  onAddValue={() => {}}
                  onRemoveValue={() => {}}
                />
              </FormSection>
              <FormSection title={'States'}>
                <TextField name={'invalid'} testID={'galleryInvalid-input'} label={'Error'} />
                <TextField
                  name={'invalidCount'}
                  testID={'galleryInvalidCount-input'}
                  label={'Error in a Short Number'}
                  inline={true}
                />
                <PickerField
                  name={'invalidChoice'}
                  testID={'galleryInvalidChoice-picker'}
                  label={'Error in a Picker'}
                  value={values.invalidChoice}
                  choices={choices}
                  getTitle={getChoiceTitle}
                />
                <TextField name={'disabled'} testID={'galleryDisabled-input'} label={'Disabled'} disabled={true} />
                <PickerField
                  name={'choice'}
                  testID={'galleryDisabledChoice-picker'}
                  label={'Disabled Picker'}
                  value={values.choice}
                  choices={choices}
                  getTitle={getChoiceTitle}
                  disabled={true}
                />
              </FormSection>
              <FormView>
                <PrimaryActionButton testID={'gallerySubmit-button'} buttonText={'Button'} onPress={() => {}} />
              </FormView>
            </GroupedFormView>
          )}
        </Formik>
      </ScrollingContentView>
    </AppView>
  );
};
