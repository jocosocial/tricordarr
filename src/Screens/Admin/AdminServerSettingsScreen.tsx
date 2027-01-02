import {Formik, type FormikHelpers} from 'formik';
import React, {useEffect} from 'react';
import {Text} from 'react-native-paper';
import * as Yup from 'yup';

import {useAdminHeaderButtons} from '#src/Components/Buttons/HeaderButtons/AdminHeaderButtons';
import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {BooleanField} from '#src/Components/Forms/Fields/BooleanField';
import {DirtyDetectionField} from '#src/Components/Forms/Fields/DirtyDetectionField';
import {PickerField} from '#src/Components/Forms/Fields/PickerField';
import {TextField} from '#src/Components/Forms/Fields/TextField';
import {FormSection} from '#src/Components/Forms/FormSection';
import {FormView} from '#src/Components/Forms/FormView';
import {GroupedFormView} from '#src/Components/Forms/GroupedFormView';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {LoadingView} from '#src/Components/Views/Static/LoadingView';
import {ServerSettingsReadOnlyWarningView} from '#src/Components/Views/Warnings/ServerSettingsReadOnlyWarningView';
import {usePrivilege} from '#src/Context/Contexts/PrivilegeContext';
import {useSnackbar} from '#src/Context/Contexts/SnackbarContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import type {EventNotificationSetting} from '#src/Enums/EventNotificationSetting';
import {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import {EventNotificationSettingHelpers} from '#src/Helpers/Enums/EventNotificationSettingHelpers';
import {UserAccessLevelHelpers} from '#src/Helpers/Enums/UserAccessLevelHelpers';
import {useAdminAccess} from '#src/Hooks/Admin/useAdminAccess';
import {useRefresh} from '#src/Hooks/List/useRefresh';
import {alertClearAuthRateLimits} from '#src/Libraries/Alerts/AdminAlerts';
import {AppPaths} from '#src/Libraries/AppPaths';
import {IntegerValidation} from '#src/Libraries/ValidationSchema';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {useClearAuthRateLimitsMutation} from '#src/Queries/Admin/AuthRateLimitMutations';
import {useAdminSettingsUpdateMutation} from '#src/Queries/Admin/SettingsMutations';
import {useAdminSettingsQuery} from '#src/Queries/Admin/SettingsQueries';
import {LoggedInScreen} from '#src/Screens/Checkpoint/LoggedInScreen';
import {NoAccessScreen} from '#src/Screens/Checkpoint/NoAccessScreen';
import type {SettingsAdminData, SettingsUpdateData} from '#src/Structs/AdminControllerStructs';

const MIN_ACCESS_CHOICES = [
  UserAccessLevel.banned,
  UserAccessLevel.moderator,
  UserAccessLevel.twitarrteam,
  UserAccessLevel.tho,
  UserAccessLevel.admin,
];

interface SettingsFormValues {
  minUserAccessLevel: string;
  enablePreregistration: boolean;
  maxAlternateAccounts: string;
  maximumTwarrts: string;
  maximumForums: string;
  maximumForumPosts: string;
  maxImageSize: string;
  maxForumPostImages: string;
  photostreamUploadRateLimit: string;
  /** Undefined when the server predates the setting, which hides the field. */
  photostreamMaxCaptureAge?: string;
  dailyReportEndHour: string;
  dailyReportEndMinute: string;
  authRateLimitEnabled: boolean;
  authRateLimitLoginFailures: string;
  authRateLimitUsernameFailures: string;
  authRateLimitIPFailures: string;
  authRateLimitRecoveryFailures: string;
  forumAutoQuarantineThreshold: string;
  postAutoQuarantineThreshold: string;
  userAutoQuarantineThreshold: string;
  allowAnimatedImages: boolean;
  shipWifiSSID: string;
  upcomingEventNotificationSeconds: string;
  upcomingEventNotificationSetting: EventNotificationSetting;
  upcomingLFGNotificationSetting: EventNotificationSetting;
  enableSiteNotificationDataCaching: boolean;
}

const validationSchema = Yup.object().shape({
  maxAlternateAccounts: IntegerValidation,
  maximumTwarrts: IntegerValidation,
  maximumForums: IntegerValidation,
  maximumForumPosts: IntegerValidation,
  maxImageSize: IntegerValidation,
  maxForumPostImages: IntegerValidation,
  photostreamUploadRateLimit: IntegerValidation,
  photostreamMaxCaptureAge: IntegerValidation.optional(),
  dailyReportEndHour: IntegerValidation.test('hour-range', 'Must be between 0 and 23.', value => Number(value) <= 23),
  dailyReportEndMinute: IntegerValidation.test(
    'minute-range',
    'Must be between 0 and 59.',
    value => Number(value) <= 59,
  ),
  authRateLimitLoginFailures: IntegerValidation,
  authRateLimitUsernameFailures: IntegerValidation,
  authRateLimitIPFailures: IntegerValidation,
  authRateLimitRecoveryFailures: IntegerValidation,
  forumAutoQuarantineThreshold: IntegerValidation,
  postAutoQuarantineThreshold: IntegerValidation,
  userAutoQuarantineThreshold: IntegerValidation,
  upcomingEventNotificationSeconds: IntegerValidation,
});

const toFormValues = (data: SettingsAdminData): SettingsFormValues => ({
  minUserAccessLevel: data.minAccessUserLevel,
  enablePreregistration: data.enablePreregistration,
  maxAlternateAccounts: String(data.maxAlternateAccounts),
  maximumTwarrts: String(data.maximumTwarrts),
  maximumForums: String(data.maximumForums),
  maximumForumPosts: String(data.maximumForumPosts),
  maxImageSize: String(data.maxImageSize),
  maxForumPostImages: String(data.maxForumPostImages),
  photostreamUploadRateLimit: String(data.photostreamUploadRateLimit),
  photostreamMaxCaptureAge: data.photostreamMaxCaptureAge?.toString(),
  dailyReportEndHour: String(data.dailyReportEndHour),
  dailyReportEndMinute: String(data.dailyReportEndMinute),
  authRateLimitEnabled: data.authRateLimitEnabled,
  authRateLimitLoginFailures: String(data.authRateLimitLoginFailures),
  authRateLimitUsernameFailures: String(data.authRateLimitUsernameFailures),
  authRateLimitIPFailures: String(data.authRateLimitIPFailures),
  authRateLimitRecoveryFailures: String(data.authRateLimitRecoveryFailures),
  forumAutoQuarantineThreshold: String(data.forumAutoQuarantineThreshold),
  postAutoQuarantineThreshold: String(data.postAutoQuarantineThreshold),
  userAutoQuarantineThreshold: String(data.userAutoQuarantineThreshold),
  allowAnimatedImages: data.allowAnimatedImages,
  shipWifiSSID: data.shipWifiSSID ?? '',
  upcomingEventNotificationSeconds: String(data.upcomingEventNotificationSeconds),
  upcomingEventNotificationSetting: data.upcomingEventNotificationSetting,
  upcomingLFGNotificationSetting: data.upcomingLFGNotificationSetting,
  enableSiteNotificationDataCaching: data.enableSiteNotificationDataCaching,
});

export const AdminServerSettingsScreen = () => {
  const {hasTwitarrTeam} = usePrivilege();
  return (
    <LoggedInScreen>
      <NoAccessScreen hasAccess={hasTwitarrTeam}>
        <AdminServerSettingsScreenInner />
      </NoAccessScreen>
    </LoggedInScreen>
  );
};

const AdminServerSettingsScreenInner = () => {
  const navigation = useCommonStack();
  const {data, refetch, isLoading} = useAdminSettingsQuery();
  const {refreshing, onRefresh} = useRefresh({refresh: refetch});
  const mutation = useAdminSettingsUpdateMutation();
  const clearMutation = useClearAuthRateLimitsMutation();
  const {canEditSettings, canClearAuthRateLimits} = useAdminAccess();
  const {setSnackbarPayload} = useSnackbar();
  const {commonStyles} = useStyles();
  const {theme} = useAppTheme();
  const getNavButtons = useAdminHeaderButtons(AppPaths.adminServerSettingsHelp());

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const onSubmit = (values: SettingsFormValues, helpers: FormikHelpers<SettingsFormValues>) => {
    const payload: SettingsUpdateData = {
      minUserAccessLevel: values.minUserAccessLevel,
      enablePreregistration: values.enablePreregistration,
      maxAlternateAccounts: Number(values.maxAlternateAccounts),
      maximumTwarrts: Number(values.maximumTwarrts),
      maximumForums: Number(values.maximumForums),
      maximumForumPosts: Number(values.maximumForumPosts),
      maxImageSize: Number(values.maxImageSize),
      maxForumPostImages: Number(values.maxForumPostImages),
      photostreamUploadRateLimit: Number(values.photostreamUploadRateLimit),
      ...(values.photostreamMaxCaptureAge === undefined
        ? undefined
        : {photostreamMaxCaptureAge: Number(values.photostreamMaxCaptureAge)}),
      dailyReportEndHour: Number(values.dailyReportEndHour),
      dailyReportEndMinute: Number(values.dailyReportEndMinute),
      authRateLimitEnabled: values.authRateLimitEnabled,
      authRateLimitLoginFailures: Number(values.authRateLimitLoginFailures),
      authRateLimitUsernameFailures: Number(values.authRateLimitUsernameFailures),
      authRateLimitIPFailures: Number(values.authRateLimitIPFailures),
      authRateLimitRecoveryFailures: Number(values.authRateLimitRecoveryFailures),
      forumAutoQuarantineThreshold: Number(values.forumAutoQuarantineThreshold),
      postAutoQuarantineThreshold: Number(values.postAutoQuarantineThreshold),
      userAutoQuarantineThreshold: Number(values.userAutoQuarantineThreshold),
      allowAnimatedImages: values.allowAnimatedImages,
      enableFeatures: [],
      disableFeatures: [],
      shipWifiSSID: values.shipWifiSSID,
      upcomingEventNotificationSeconds: Number(values.upcomingEventNotificationSeconds),
      upcomingEventNotificationSetting: values.upcomingEventNotificationSetting,
      upcomingLFGNotificationSetting: values.upcomingLFGNotificationSetting,
      enableSiteNotificationDataCaching: values.enableSiteNotificationDataCaching,
    };
    mutation.mutate(payload, {
      onSuccess: () => {
        setSnackbarPayload({message: 'Server settings saved.', messageType: 'success'});
        helpers.resetForm({values});
      },
      onSettled: () => helpers.setSubmitting(false),
    });
  };

  const onClearLockouts = () =>
    alertClearAuthRateLimits(() =>
      clearMutation.mutate(undefined, {
        onSuccess: result => {
          const count = result.clearedCount;
          setSnackbarPayload({
            message: `Cleared ${count} login ${count === 1 ? 'lockout' : 'lockouts'}.`,
            messageType: 'success',
          });
        },
      }),
    );

  if (isLoading && !data) {
    return (
      <AppView>
        <LoadingView />
      </AppView>
    );
  }
  if (!data) {
    return (
      <AppView>
        <ScrollingContentView
          isStack={true}
          refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
          <PaddedContentView padTop={true}>
            <Text style={commonStyles.onBackground}>Unable to load server settings. Pull to retry.</Text>
          </PaddedContentView>
        </ScrollingContentView>
      </AppView>
    );
  }

  return (
    <AppView>
      <ServerSettingsReadOnlyWarningView />
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}>
        <Formik
          initialValues={toFormValues(data)}
          onSubmit={onSubmit}
          validationSchema={validationSchema}
          enableReinitialize={true}>
          {({handleSubmit, isSubmitting, isValid, dirty, values}) => (
            <GroupedFormView>
              <DirtyDetectionField />
              {canEditSettings && (
                <FormView>
                  <PrimaryActionButton
                    testID={'settingsSave-button'}
                    buttonText={'Save Settings'}
                    onPress={handleSubmit}
                    disabled={!dirty || !isValid || isSubmitting}
                    isLoading={isSubmitting}
                  />
                </FormView>
              )}
              <FormSection title={'Access'}>
                <PickerField
                  name={'minUserAccessLevel'}
                  testID={'minAccess-picker'}
                  label={'Minimum Access Level'}
                  value={values.minUserAccessLevel}
                  choices={MIN_ACCESS_CHOICES}
                  getTitle={value => UserAccessLevelHelpers.getLabel(value as UserAccessLevel)}
                  disabled={!canEditSettings}
                />
                <BooleanField
                  name={'enablePreregistration'}
                  testID={'prereg-switch'}
                  label={'Enable Pre-Registration'}
                  disabled={!canEditSettings}
                />
              </FormSection>
              <FormSection title={'Limits'}>
                <TextField
                  name={'maxAlternateAccounts'}
                  testID={'maxAlts-field'}
                  label={'Max Alternate Accounts'}
                  keyboardType={'number-pad'}
                  inline={true}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'maximumTwarrts'}
                  testID={'maxTwarrts-field'}
                  label={'Maximum Twarrts'}
                  keyboardType={'number-pad'}
                  inline={true}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'maximumForums'}
                  testID={'maxForums-field'}
                  label={'Maximum Forums'}
                  keyboardType={'number-pad'}
                  inline={true}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'maximumForumPosts'}
                  testID={'maxForumPosts-field'}
                  label={'Maximum Forum Posts'}
                  keyboardType={'number-pad'}
                  inline={true}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'maxImageSize'}
                  testID={'maxImageSize-field'}
                  label={'Max Image Size (bytes)'}
                  keyboardType={'number-pad'}
                  inline={true}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'maxForumPostImages'}
                  testID={'maxForumPostImages-field'}
                  label={'Max Images Per Forum Post'}
                  keyboardType={'number-pad'}
                  inline={true}
                  disabled={!canEditSettings}
                />
              </FormSection>
              <FormSection title={'Rate Limits'}>
                <TextField
                  name={'photostreamUploadRateLimit'}
                  testID={'photostreamRate-field'}
                  label={'Photostream Upload Rate Limit (seconds)'}
                  keyboardType={'number-pad'}
                  inline={true}
                  infoText={'0 disables the limit.'}
                  disabled={!canEditSettings}
                />
                {values.photostreamMaxCaptureAge !== undefined && (
                  <TextField
                    name={'photostreamMaxCaptureAge'}
                    testID={'photostreamMaxAge-field'}
                    label={'Photostream Max Photo Age (seconds)'}
                    keyboardType={'number-pad'}
                    inline={true}
                    infoText={'0 disables the limit.'}
                    disabled={!canEditSettings}
                  />
                )}
                <BooleanField
                  name={'authRateLimitEnabled'}
                  testID={'authRateLimitEnabled-switch'}
                  label={'Login Rate Limiting'}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'authRateLimitLoginFailures'}
                  testID={'authRateLimitLogin-field'}
                  label={'Failed Logins per User per IP (15 min)'}
                  keyboardType={'number-pad'}
                  inline={true}
                  infoText={'0 disables this limit.'}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'authRateLimitUsernameFailures'}
                  testID={'authRateLimitUsername-field'}
                  label={'Failed Logins per User, All IPs (1 hr)'}
                  keyboardType={'number-pad'}
                  inline={true}
                  infoText={'0 disables this limit.'}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'authRateLimitIPFailures'}
                  testID={'authRateLimitIP-field'}
                  label={'Failed Auth Attempts per IP (15 min)'}
                  keyboardType={'number-pad'}
                  inline={true}
                  infoText={'0 disables this limit.'}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'authRateLimitRecoveryFailures'}
                  testID={'authRateLimitRecovery-field'}
                  label={'Failed Recoveries / Username Lookups (1 hr)'}
                  keyboardType={'number-pad'}
                  inline={true}
                  infoText={'0 disables this limit.'}
                  disabled={!canEditSettings}
                />
                {canClearAuthRateLimits && (
                  <PrimaryActionButton
                    testID={'authRateLimitClear-button'}
                    buttonText={'Clear Login Rate Limit Lockouts'}
                    buttonColor={theme.colors.twitarrNeutralButton}
                    onPress={onClearLockouts}
                    disabled={clearMutation.isPending}
                    isLoading={clearMutation.isPending}
                  />
                )}
              </FormSection>
              <FormSection title={'Auto-Quarantine'}>
                <TextField
                  name={'forumAutoQuarantineThreshold'}
                  testID={'forumQuarantine-field'}
                  label={'Forum Auto-Quarantine Threshold'}
                  keyboardType={'number-pad'}
                  inline={true}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'postAutoQuarantineThreshold'}
                  testID={'postQuarantine-field'}
                  label={'Post Auto-Quarantine Threshold'}
                  keyboardType={'number-pad'}
                  inline={true}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'userAutoQuarantineThreshold'}
                  testID={'userQuarantine-field'}
                  label={'User Auto-Quarantine Threshold'}
                  keyboardType={'number-pad'}
                  inline={true}
                  disabled={!canEditSettings}
                />
              </FormSection>
              <FormSection title={'Notifications'}>
                <TextField
                  name={'upcomingEventNotificationSeconds'}
                  testID={'eventNotifySeconds-field'}
                  label={'Upcoming Event Notification (seconds)'}
                  keyboardType={'number-pad'}
                  inline={true}
                  disabled={!canEditSettings}
                />
                <PickerField
                  name={'upcomingEventNotificationSetting'}
                  testID={'eventNotify-picker'}
                  label={'Upcoming Event Notifications'}
                  value={values.upcomingEventNotificationSetting}
                  choices={EventNotificationSettingHelpers.all}
                  getTitle={value => EventNotificationSettingHelpers.getLabel(value as EventNotificationSetting)}
                  disabled={!canEditSettings}
                />
                <PickerField
                  name={'upcomingLFGNotificationSetting'}
                  testID={'lfgNotify-picker'}
                  label={'Upcoming LFG Notifications'}
                  value={values.upcomingLFGNotificationSetting}
                  choices={EventNotificationSettingHelpers.all}
                  getTitle={value => EventNotificationSettingHelpers.getLabel(value as EventNotificationSetting)}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'shipWifiSSID'}
                  testID={'ssid-field'}
                  label={'Ship Wi-Fi SSID'}
                  disabled={!canEditSettings}
                />
                <BooleanField
                  name={'enableSiteNotificationDataCaching'}
                  testID={'siteCache-switch'}
                  label={'Site Notification Data Caching'}
                  disabled={!canEditSettings}
                />
              </FormSection>
              <FormSection title={'Misc'}>
                <BooleanField
                  name={'allowAnimatedImages'}
                  testID={'animated-switch'}
                  label={'Allow Animated Images'}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'dailyReportEndHour'}
                  testID={'dailyReportEndHour-field'}
                  label={'Daily Report Cutoff Hour (0-23, ship time)'}
                  keyboardType={'number-pad'}
                  inline={true}
                  infoText={'The default daily report period is the 24 hours ending at this time. 17 is 5 PM.'}
                  disabled={!canEditSettings}
                />
                <TextField
                  name={'dailyReportEndMinute'}
                  testID={'dailyReportEndMinute-field'}
                  label={'Daily Report Cutoff Minute (0-59)'}
                  keyboardType={'number-pad'}
                  inline={true}
                  disabled={!canEditSettings}
                />
              </FormSection>
            </GroupedFormView>
          )}
        </Formik>
      </ScrollingContentView>
    </AppView>
  );
};
