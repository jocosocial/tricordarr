import {StackScreenProps} from '@react-navigation/stack';
import {FormikHelpers} from 'formik';
import React, {useCallback, useEffect} from 'react';

import {useCommunitySupportHelpHeaderButtons} from '#src/Components/Buttons/HeaderButtons/CommunitySupportHeaderButtons';
import {CommunitySupportReportForm} from '#src/Components/Forms/CommunitySupport/CommunitySupportReportForm';
import {AppView} from '#src/Components/Views/AppView';
import {getMentionSuggestionsMaxHeight} from '#src/Components/Views/Content/ContentPostMentionSuggestionsView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useCommunitySupportCacheReducer} from '#src/Hooks/CommunitySupport/useCommunitySupportCacheReducer';
import {
  getEmptyCommunitySupportReportFormValues,
  toCommunitySupportReportCreateData,
} from '#src/Libraries/CommunitySupport/CommunitySupportForm';
import {createLogger} from '#src/Libraries/Logger';
import {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useCommunitySupportReportCreateMutation} from '#src/Queries/CommunitySupport/CommunitySupportMutations';
import {useUserProfileQuery} from '#src/Queries/User/UserQueries';
import {CommunitySupportFeatureScreen} from '#src/Screens/Checkpoint/CommunitySupportFeatureScreen';
import {CommunitySupportReportFormValues} from '#src/Types/FormValues';

const logger = createLogger('CommunitySupportReportCreateScreen.tsx');

type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.communitySupportReportCreateScreen>;

/**
 * Form for filing a Community Support report. On success the user lands on the new report.
 */
const CommunitySupportReportCreateScreenInner = ({navigation}: Props) => {
  const createMutation = useCommunitySupportReportCreateMutation();
  const {createReport} = useCommunitySupportCacheReducer();
  const {data: profilePublicData} = useUserProfileQuery();
  const getNavButtons = useCommunitySupportHelpHeaderButtons();
  const {styleDefaults} = useStyles();
  // The person fields list their suggestions below the input, so keep room for the whole list above the keyboard.
  const keyboardClearance = getMentionSuggestionsMaxHeight() + styleDefaults.marginSize;

  const initialValues = getEmptyCommunitySupportReportFormValues(profilePublicData?.header.username);

  /**
   * Files the report and patches the caches from the response, then replaces this screen with the new
   * report. A failure has already raised the error snackbar via useTokenAuthMutation, so it is only
   * logged here and swallowed rather than escaping into Formik's submit handling.
   */
  const onSubmit = useCallback(
    async (
      values: CommunitySupportReportFormValues,
      _helpers: FormikHelpers<CommunitySupportReportFormValues>,
    ): Promise<void> => {
      try {
        const response = await createMutation.mutateAsync({createData: toCommunitySupportReportCreateData(values)});
        createReport(response.data);
        navigation.replace(CommonStackComponents.communitySupportReportScreen, {reportID: response.data.id});
      } catch (error) {
        logger.error('Community Support report create failed.', error);
      }
    },
    [createMutation, createReport, navigation],
  );

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [getNavButtons, navigation]);

  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true} bottomOffset={keyboardClearance}>
        <PaddedContentView padTop={true}>
          <CommunitySupportReportForm initialValues={initialValues} onSubmit={onSubmit} />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};

export const CommunitySupportReportCreateScreen = (props: Props) => {
  return (
    <CommunitySupportFeatureScreen>
      <CommunitySupportReportCreateScreenInner {...props} />
    </CommunitySupportFeatureScreen>
  );
};
