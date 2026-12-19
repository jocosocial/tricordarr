import type {StackScreenProps} from '@react-navigation/stack';
import type {FormikHelpers} from 'formik';
import React, {useEffect, useMemo} from 'react';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {AdminDailyReportSectionForm} from '#src/Components/Forms/Admin/AdminDailyReportSectionForm';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {ErrorView} from '#src/Components/Views/Static/ErrorView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {AppPaths} from '#src/Libraries/AppPaths';
import {
  buildDailyReportSectionUpdate,
  DAILY_REPORT_DRAFTED_HINT,
  DAILY_REPORT_FREE_FORM_HINT,
  getDailyReportSection,
  getDailyReportSectionText,
} from '#src/Libraries/DailyReport';
import type {CommonStackComponents, CommonStackParamList} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useDailyReportUpdateMutation} from '#src/Queries/Admin/DailyReportMutations';
import {useDailyReportQuery} from '#src/Queries/Admin/DailyReportQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {AdminDailyReportSectionFormValues} from '#src/Types/FormValues';

type Props = StackScreenProps<CommonStackParamList, typeof CommonStackComponents.adminDailyReportSectionEditScreen>;

/**
 * Edits one text section of a draft daily report. Saving sends only that section, so a slow connection loses at
 * most one section's edits.
 */
export const AdminDailyReportSectionEditScreen = (props: Props) => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminDailyReportSectionEditScreenInner {...props} />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminDailyReportSectionEditScreenInner = ({navigation, route}: Props) => {
  const {reportID, section: sectionKey} = route.params;
  const section = getDailyReportSection(sectionKey);
  const {data: report, refetch, isLoading} = useDailyReportQuery(reportID);
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const updateMutation = useDailyReportUpdateMutation();
  const {setSnackbarPayload} = useSnackbar();
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminDailyReportsHelp());

  useEffect(() => {
    navigation.setOptions({title: section?.label ?? 'Edit Section', headerRight: getNavButtons});
  }, [getNavButtons, navigation, section?.label]);

  const initialValues = useMemo<AdminDailyReportSectionFormValues | undefined>(
    () => (report && section ? {text: getDailyReportSectionText(report, section.key)} : undefined),
    [report, section],
  );

  /**
   * Saves the section, then goes back to the report. Awaits the mutation so the form stays busy until the server
   * answers.
   */
  const onSubmit = async (
    values: AdminDailyReportSectionFormValues,
    helpers: FormikHelpers<AdminDailyReportSectionFormValues>,
  ) => {
    if (!section) {
      helpers.setSubmitting(false);
      return;
    }
    try {
      await updateMutation.mutateAsync({reportID, data: buildDailyReportSectionUpdate(section.key, values.text)});
      setSnackbarPayload({message: 'Section saved.', messageType: 'success'});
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

  if (!section || !initialValues) {
    return (
      <ErrorView
        refreshing={refreshing}
        onRefresh={onRefresh}
        onRetry={onRefresh}
        message={
          section
            ? 'This daily report could not be loaded. It may have been deleted.'
            : 'This report section does not exist.'
        }
      />
    );
  }

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <AdminDailyReportSectionForm
          initialValues={initialValues}
          onSubmit={onSubmit}
          label={section.label}
          hint={section.drafted ? DAILY_REPORT_DRAFTED_HINT : DAILY_REPORT_FREE_FORM_HINT}
        />
      </ScrollingContentView>
    </AppView>
  );
};
