import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useEffect, useState} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AdminDailyReportCreateForm} from '#src/Components/Forms/Admin/AdminDailyReportCreateForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {
  buildDailyReportCreateData,
  DAILY_REPORT_DEFAULT_CUTOFF,
  getDefaultDailyReportWindow,
} from '#src/Libraries/DailyReport';
import {instantToPickerValues, pickerValuesToInstant} from '#src/Libraries/Time/ShipTime';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useDailyReportCreateMutation} from '#src/Queries/Admin/DailyReportMutations';
import {useAdminSettingsQuery} from '#src/Queries/Admin/SettingsQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {AdminDailyReportCreateFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminDailyReportCreateScreen>;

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
  const openPath = useOpenPath();
  const createMutation = useDailyReportCreateMutation();
  const {data: settings, isLoading: settingsLoading} = useAdminSettingsQuery();
  const {tzAtTime, zones} = useTimeZone();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminDailyReportsHelp());
  // Fixed for the life of the screen, so the form's starting period doesn't move under the user.
  const [now] = useState(() => new Date());

  useEffect(() => {
    navigation.setOptions({headerRight: getNavButtons});
  }, [getNavButtons, navigation]);

  /**
   * Creates the report, then replaces this screen with it. Awaits the mutation so the form stays busy until the
   * server answers.
   */
  const onSubmit = async (
    values: AdminDailyReportCreateFormValues,
    helpers: FormikHelpers<AdminDailyReportCreateFormValues>,
  ) => {
    const window = values.customPeriod
      ? {
          start: pickerValuesToInstant({date: values.startDate, time: values.startTime}, zones),
          end: pickerValuesToInstant({date: values.endDate, time: values.endTime}, zones),
        }
      : undefined;
    try {
      const response = await createMutation.mutateAsync(buildDailyReportCreateData(values.title, window));
      setSnackbarPayload({message: 'Daily report drafted.', messageType: 'success'});
      openPath(AppPaths.adminDailyReport(response.data.id), {mode: 'replace'});
    } catch {
      // useTokenAuthMutation already reports the error.
    } finally {
      helpers.setSubmitting(false);
    }
  };

  // The form takes its starting values once, so wait for the cutoff setting. If it can't be read, the server's
  // usual 5 PM is the best guess.
  if (settingsLoading) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }

  // A custom period starts out as the period the server would draft by default.
  const cutoff = settings
    ? {hour: settings.dailyReportEndHour, minute: settings.dailyReportEndMinute}
    : DAILY_REPORT_DEFAULT_CUTOFF;
  const defaultWindow = getDefaultDailyReportWindow(now, cutoff, tzAtTime);
  // Only used if the default period somehow isn't a valid moment.
  const cutoffTime = {hours: cutoff.hour, minutes: cutoff.minute};
  const start = instantToPickerValues(defaultWindow.start, zones);
  const end = instantToPickerValues(defaultWindow.end, zones);
  const initialValues: AdminDailyReportCreateFormValues = {
    title: '',
    customPeriod: false,
    startDate: start?.date ?? now,
    startTime: start?.time ?? cutoffTime,
    endDate: end?.date ?? now,
    endTime: end?.time ?? cutoffTime,
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <AdminDailyReportCreateForm initialValues={initialValues} onSubmit={onSubmit} />
      </ScrollingContentView>
    </AppView>
  );
};
