import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useEffect} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AdminDailyReportDetailsForm} from '#src/Components/Forms/Admin/AdminDailyReportDetailsForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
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
  const {data: report, refetch, isLoading} = useDailyReportQuery(reportID);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const {tzAtTime} = useTimeZone();
  const updateMutation = useDailyReportUpdateMutation();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons(CommonStackComponents.adminDailyReportsHelpScreen);

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [getNavButtons, navigation]);

  // The form takes its starting values once, and only renders after the report has loaded.
  const start = report ? splitDailyReportDateTime(report.windowStart, tzAtTime) : undefined;
  const end = report ? splitDailyReportDateTime(report.windowEnd, tzAtTime) : undefined;
  const initialValues: AdminDailyReportDetailsFormValues | undefined =
    report && start && end
      ? {
          title: report.title,
          startDate: start.date,
          startTime: start.time,
          endDate: end.date,
          endTime: end.time,
        }
      : undefined;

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
          windowStart: combineDailyReportDateTime(values.startDate, values.startTime, tzAtTime).toISOString(),
          windowEnd: combineDailyReportDateTime(values.endDate, values.endTime, tzAtTime).toISOString(),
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

  if (isLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  if (!initialValues) {
    return (
      <ErrorView
        refreshing={refreshing}
        onRefresh={onRefresh}
        onRetry={onRefresh}
        message={'This daily report could not be loaded. It may have been deleted.'}
      />
    );
  }

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <AdminDailyReportDetailsForm initialValues={initialValues} onSubmit={onSubmit} />
      </ScrollingContentView>
    </AppView>
  );
};
