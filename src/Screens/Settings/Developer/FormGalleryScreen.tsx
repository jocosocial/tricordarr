import {Formik} from 'formik';
import React from 'react';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import {SecureTextField} from '#src/Components/Forms/Fields/SecureTextField';
import {SliderField} from '#src/Components/Forms/Fields/SliderField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';

const initialValues = {
  text: '',
  notes: '',
  password: '',
  choice: 'one',
  enabled: false,
  amount: 3,
};

const choices = ['one', 'two', 'three'];

/**
 * Developer reference that renders each form field once in a bare FormView and once in a FormSection, as a single
 * place to check form spacing after a layout change.
 */
export const FormGalleryScreen = () => {
  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <Formik initialValues={initialValues} onSubmit={() => {}}>
          {({values}) => (
            <>
              <FormView>
                <TextField name={'text'} testID={'galleryText-input'} label={'Text'} />
                <TextField
                  name={'notes'}
                  testID={'galleryNotes-input'}
                  label={'Multiline'}
                  multiline={true}
                  numberOfLines={2}
                />
                <SecureTextField name={'password'} testID={'galleryPassword-input'} label={'Password'} />
                <PickerField
                  name={'choice'}
                  testID={'galleryChoice-picker'}
                  label={'Picker'}
                  value={values.choice}
                  choices={choices}
                  getTitle={value => value ?? 'None'}
                />
                <PrimaryActionButton testID={'gallerySubmit-button'} buttonText={'Button'} onPress={() => {}} />
              </FormView>
              <FormSection title={'Section'}>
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
                <TextField name={'text'} testID={'gallerySectionText-input'} label={'Text in a section'} />
              </FormSection>
            </>
          )}
        </Formik>
      </ScrollingContentView>
    </AppView>
  );
};
