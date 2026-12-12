import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useEffect, useMemo} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AdminDailyReportDetailsForm} from '#src/Components/Forms/Admin/AdminDailyReportDetailsForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {combineDailyReportDateTime, splitDailyReportDateTime} from '#src/Libraries/DailyReport';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useDailyReportUpdateMutation} from '#src/Queries/Admin/DailyReportMutations';
import {useDailyReportQuery} from '#src/Queries/Admin/DailyReportQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {AdminDailyReportDetailsFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.adminDailyReportDetailsEditScreen>;

/**
 * Edits a draft daily report's title and reporting period.
 */
export const AdminDailyReportDetailsEditScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminDailyReportDetailsEditScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminDailyReportDetailsEditScreenInner = ({navigation, route}: Props) => {
  const {reportID} = route.params;
  const {data: report} = useDailyReportQuery(reportID);
  const updateMutation = useDailyReportUpdateMutation();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons(CommonStackComponents.adminDailyReportsHelpScreen);

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [getNavButtons, navigation]);

  const initialValues = useMemo<AdminDailyReportDetailsFormValues | undefined>(() => {
    if (!report) {
      return undefined;
    }
    const start = splitDailyReportDateTime(report.windowStart);
    const end = splitDailyReportDateTime(report.windowEnd);
    return {
      title: report.title,
      startDate: start.date,
      startTime: start.time,
      endDate: end.date,
      endTime: end.time,
    };
  }, [report]);

  /**
   * Saves the title and period, then goes back to the report. Awaits the mutation so the form stays busy until the
   * server answers.
   */
  const onSubmit = async (
    values: AdminDailyReportDetailsFormValues,
    helpers: FormikHelpers<AdminDailyReportDetailsFormValues>,
  ) => {
    try {
      await updateMutation.mutateAsync({
        reportID,
        data: {
          title: values.title.trim(),
          windowStart: combineDailyReportDateTime(values.startDate, values.startTime).toISOString(),
          windowEnd: combineDailyReportDateTime(values.endDate, values.endTime).toISOString(),
        },
      });
      setSnackbarPayload({message: 'Daily report updated.', messageType: 'success'});
      navigation.goBack();
    } catch {
      // useTokenAuthMutation already reports the error.
    } finally {
      helpers.setSubmitting(false);
    }
  };

  return (
    <AppView>
      {initialValues ? (
        <ScrollingContentView isStack={true}>
          <AdminDailyReportDetailsForm initialValues={initialValues} onSubmit={onSubmit} />
        </ScrollingContentView>
      ) : (
        <LoadingView />
      )}
    </AppView>
  );
};
