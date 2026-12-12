import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useEffect, useMemo} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AdminDailyReportCreateForm} from '#src/Components/Forms/Admin/AdminDailyReportCreateForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {combineDailyReportDateTime} from '#src/Libraries/DailyReport';
import {CommonStackComponents, type CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useDailyReportCreateMutation} from '#src/Queries/Admin/DailyReportMutations';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {DailyReportCreateData} from '#src/Structs/DailyReportStructs';
import type {AdminDailyReportCreateFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, CommonStackComponents.adminDailyReportCreateScreen>;

/**
 * Drafts a new daily report from the server's data.
 */
export const AdminDailyReportCreateScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminDailyReportCreateScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminDailyReportCreateScreenInner = ({navigation}: Props) => {
  const createMutation = useDailyReportCreateMutation();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons(CommonStackComponents.adminDailyReportsHelpScreen);

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [getNavButtons, navigation]);

  // A custom period starts out as yesterday 5PM to today 5PM, the server's usual default.
  const initialValues = useMemo<AdminDailyReportCreateFormValues>(() => {
    const today = new Date();
    const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1);
    return {
      title: '',
      customPeriod: false,
      startDate: yesterday,
      startTime: {hours: 17, minutes: 0},
      endDate: today,
      endTime: {hours: 17, minutes: 0},
    };
  }, []);

  /**
   * Creates the report, then replaces this screen with it. Awaits the mutation so the form stays busy until the
   * server answers.
   */
  const onSubmit = async (
    values: AdminDailyReportCreateFormValues,
    helpers: FormikHelpers<AdminDailyReportCreateFormValues>,
  ) => {
    const title = values.title.trim();
    const data: DailyReportCreateData = {
      ...(title && {title}),
      ...(values.customPeriod && {
        windowStart: combineDailyReportDateTime(values.startDate, values.startTime).toISOString(),
        windowEnd: combineDailyReportDateTime(values.endDate, values.endTime).toISOString(),
      }),
    };
    try {
      const response = await createMutation.mutateAsync(data);
      setSnackbarPayload({message: 'Daily report drafted.', messageType: 'success'});
      navigation.replace(CommonStackComponents.adminDailyReportScreen, {reportID: response.data.id});
    } catch {
      // useTokenAuthMutation already reports the error.
    } finally {
      helpers.setSubmitting(false);
    }
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <AdminDailyReportCreateForm initialValues={initialValues} onSubmit={onSubmit} />
      </ScrollingContentView>
    </AppView>
  );
};
