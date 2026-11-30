import {StackScreenProps} from '@react-navigation/stack';
import {FormikHelpers} from 'formik';
import React, {useCallback} from 'react';

import {CommunitySupportStatusForm} from '#src/Components/Forms/CommunitySupport/CommunitySupportStatusForm';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {useCommunitySupportCacheReducer} from '#src/Hooks/CommunitySupport/useCommunitySupportCacheReducer';
import {
  getEmptyCommunitySupportStatusFormValues,
  toCommunitySupportStatusChangeData,
} from '#src/Libraries/CommunitySupport/CommunitySupportForm';
import {createLogger} from '#src/Libraries/Logger';
import {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useCommunitySupportStatusMutation} from '#src/Queries/CommunitySupport/CommunitySupportMutations';
import {useCommunitySupportReportQuery} from '#src/Queries/CommunitySupport/CommunitySupportQueries';
import {CommunitySupportFeatureScreen} from '#src/Screens/Checkpoint/CommunitySupportFeatureScreen';
import {CommunitySupportStatusFormValues} from '#src/Types/FormValues';

const logger = createLogger('CommunitySupportReportStatusScreen.tsx');

type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.communitySupportReportStatusScreen>;

/**
 * Form for changing a report's status. On success the caches follow the response and the user is
 * returned to the report.
 */
const CommunitySupportReportStatusScreenInner = ({navigation, route}: Props) => {
  const {reportID} = route.params;
  const {data: report} = useCommunitySupportReportQuery(reportID);
  const statusMutation = useCommunitySupportStatusMutation();
  const {updateReport} = useCommunitySupportCacheReducer();

  /**
   * Changes the status and patches the caches from the response. A failure has already raised the error
   * snackbar via useTokenAuthMutation, so it is only logged here and swallowed rather than escaping
   * into Formik's submit handling.
   */
  const onSubmit = useCallback(
    async (
      values: CommunitySupportStatusFormValues,
      _helpers: FormikHelpers<CommunitySupportStatusFormValues>,
    ): Promise<void> => {
      try {
        const response = await statusMutation.mutateAsync({
          reportID,
          statusData: toCommunitySupportStatusChangeData(values),
        });
        updateReport(response.data, report);
        navigation.goBack();
      } catch (error) {
        logger.error('Community Support status change failed.', error);
      }
    },
    [statusMutation, reportID, updateReport, report, navigation],
  );

  if (!report) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  return (
    <AppView>
      <ScrollingContentView isStack={true} overScroll={true}>
        <PaddedContentView padTop={true}>
          <CommunitySupportStatusForm
            initialValues={getEmptyCommunitySupportStatusFormValues(report.status)}
            currentStatus={report.status}
            onSubmit={onSubmit}
          />
        </PaddedContentView>
      </ScrollingContentView>
    </AppView>
  );
};

export const CommunitySupportReportStatusScreen = (props: Props) => {
  return (
    <CommunitySupportFeatureScreen>
      <CommunitySupportReportStatusScreenInner {...props} />
    </CommunitySupportFeatureScreen>
  );
};
