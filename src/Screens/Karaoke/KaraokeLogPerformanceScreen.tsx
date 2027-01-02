import type {StackScreenProps} from '@react-navigation/stack';
import {Formik, type FormikHelpers} from 'formik';
import React, {useCallback} from 'react';
import * as Yup from 'yup';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {SwiftarrFeature} from '#src/Enums/AppFeatures';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useKaraokeLogPerformanceMutation} from '#src/Queries/Karaoke/KaraokeMutations';
import {DisabledFeatureScreen} from '#src/Screens/Checkpoint/DisabledFeatureScreen';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {PreRegistrationScreen} from '#src/Screens/Checkpoint/PreRegistrationScreen';
import type {NoteCreateData} from '#src/Structs/ControllerStructs';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.karaokeLogPerformanceScreen>;

/**
 * Pure write action (logs a performance under the current user), so this stays behind
 * LoggedInScreen even though the rest of Karaoke is viewable while logged out.
 */
export const KaraokeLogPerformanceScreen = (props: Props) => {
  return (
    <LoggedInScreen>
      <PreRegistrationScreen helpPath={AppPaths.karaokeHelp()}>
        <DisabledFeatureScreen feature={SwiftarrFeature.karaoke} urlPath={'/karaoke/logperformance'}>
          <KaraokeLogPerformanceScreenInner {...props} />
        </DisabledFeatureScreen>
      </PreRegistrationScreen>
    </LoggedInScreen>
  );
};

const validationSchema = Yup.object().shape({
  performers: Yup.string().trim().required('Performers are required'),
});

/**
 * Form that logs who performed a song. Submit is disabled while the log request is in flight.
 */
const KaraokeLogPerformanceScreenInner = ({navigation, route}: Props) => {
  const {songID, artist, songName} = route.params;
  const logMutation = useKaraokeLogPerformanceMutation();

  const onSubmit = useCallback(
    (values: {performers: string}, helpers: FormikHelpers<{performers: string}>) => {
      const note: NoteCreateData = {note: values.performers.trim()};
      logMutation.mutate(
        {songID, artist, songName, note},
        {
          onSuccess: () => {
            navigation.goBack();
          },
          onSettled: () => helpers.setSubmitting(false),
        },
      );
    },
    [songID, artist, songName, logMutation, navigation],
  );

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <Formik initialValues={{performers: ''}} validationSchema={validationSchema} onSubmit={onSubmit}>
          {({handleSubmit, isValid, isSubmitting}) => (
            <GroupedFormView>
              <FormSection>
                <DataFieldListItem title={'Song'} description={`${artist} – ${songName}`} />
                <TextField
                  name={'performers'}
                  testID={'karaokePerformers-field'}
                  label={'Performers'}
                  maxLength={500}
                />
              </FormSection>
              <FormView>
                <PrimaryActionButton
                  testID={'karaokeLogPerformance-button'}
                  keyboardSubmit={true}
                  buttonText={'Create Log Entry'}
                  onPress={handleSubmit}
                  disabled={!isValid || isSubmitting || logMutation.isPending}
                  isLoading={logMutation.isPending}
                />
              </FormView>
            </GroupedFormView>
          )}
        </Formik>
      </ScrollingContentView>
    </AppView>
  );
};
