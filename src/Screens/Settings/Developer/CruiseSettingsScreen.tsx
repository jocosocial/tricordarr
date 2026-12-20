import type {FormikHelpers} from 'formik';
import React, {useState} from 'react';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {AppRefreshControl} from '#src/Components/Controls/AppRefreshControl';
import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormSection} from '#src/Components/Forms/FormSection';
import {CruiseSettingsForm} from '#src/Components/Forms/Settings/CruiseSettingsForm';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {AppView} from '#src/Components/Views/AppView';
import {PaddedContentView} from '#src/Components/Views/Content/PaddedContentView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useSession} from '#src/Context/Contexts/SessionContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {useDismissMinAccessWarning} from '#src/Hooks/Account/useDismissMinAccessWarning';
import {useSchedApiKey} from '#src/Hooks/Account/useSchedApiKey';
import {useDisablePreRegistration} from '#src/Hooks/Onboarding/useDisablePreRegistration';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {createLogger} from '#src/Libraries/Logger';
import {pickerDateToWallClock, wallClockOfInstant, wallClockToPickerDate} from '#src/Libraries/Time/ShipTime';
import type {CruiseSettingsFormValues} from '#src/Types/FormValues';

const logger = createLogger('CruiseSettingsScreen.tsx');

export const CruiseSettingsScreen = () => {
  const serverProfile = useServerProfile();
  const {updateServerProfile} = serverProfile;
  const {currentSession, setPreRegistrationOverride} = useSession();
  const {preRegistrationMode} = usePreRegistration();
  const {promptDisablePreRegistration} = useDisablePreRegistration();
  const {theme} = useAppTheme();
  const [refreshing, setRefreshing] = useState(false);
  const {updateClientSettings} = useClientSettings();
  const {dismissMinAccessWarning, setDismissMinAccessWarning} = useDismissMinAccessWarning();
  const {schedApiKey, isLoading: isSchedApiKeyLoading, hasAccount, setSchedApiKey} = useSchedApiKey();

  // The key comes from secure storage after the first render, so the form waits for it. Pushing a value into a secure
  // field that is already on screen draws its dots too wide, and on iOS they wrap onto a second line.
  const initialValues: CruiseSettingsFormValues = {
    portTimeZoneID: serverProfile.portTimeZoneID,
    cruiseLength: serverProfile.cruiseLength.toString(),
    // The calendar date of embarkation in the port zone, as a picker date: the instant itself, read in the device
    // zone, is the evening before on a phone west of the port.
    startDate: wallClockToPickerDate(wallClockOfInstant(serverProfile.cruiseStartDate, serverProfile.portTimeZoneID)),
    schedBaseUrl: serverProfile.schedBaseUrl,
    schedApiKey: schedApiKey ?? '',
    shipCode: serverProfile.shipCode,
  };

  /**
   * Saves the cruise settings. The Sched API key goes to secure storage on this device, never into the
   * server profile, so reloading from the server cannot overwrite it.
   */
  const onSubmit = (values: CruiseSettingsFormValues, helpers: FormikHelpers<CruiseSettingsFormValues>) => {
    // The picker date carries a calendar date (see wallClockToPickerDate); the time of day on it means nothing.
    const {year, month, day} = pickerDateToWallClock(values.startDate, {hours: 0, minutes: 0});
    const y = String(year).padStart(4, '0');
    const m = String(month).padStart(2, '0');
    const d = String(day).padStart(2, '0');
    updateServerProfile({
      portTimeZoneID: values.portTimeZoneID,
      cruiseLength: Number(values.cruiseLength),
      cruiseStartDateStr: `${y}-${m}-${d}`,
      schedBaseUrl: values.schedBaseUrl,
      shipCode: values.shipCode,
    });
    if (hasAccount && values.schedApiKey.trim() !== (schedApiKey ?? '')) {
      setSchedApiKey(values.schedApiKey).catch(() => logger.error('Failed to save the Sched API key.'));
    }
    helpers.setSubmitting(false);
    helpers.resetForm({
      values: {
        portTimeZoneID: values.portTimeZoneID,
        cruiseLength: values.cruiseLength,
        startDate: values.startDate,
        schedBaseUrl: values.schedBaseUrl,
        schedApiKey: values.schedApiKey.trim(),
        shipCode: values.shipCode,
      },
    });
  };

  const reloadClientConfig = async () => {
    setRefreshing(true);
    await updateClientSettings();
    setRefreshing(false);
  };

  /**
   * Enables pre-registration mode, or prompts to disable it via the shared disable flow.
   */
  const togglePreRegistrationMode = async () => {
    if (!currentSession) {
      logger.error('Cannot toggle pre-registration mode: no current session');
      return;
    }
    if (preRegistrationMode) {
      promptDisablePreRegistration();
      return;
    }
    logger.debug('toggling pre-registration mode to', true);
    await setPreRegistrationOverride(currentSession.serverUrl, true);
  };

  const handleDismissMinAccessWarning = () => {
    setDismissMinAccessWarning(!dismissMinAccessWarning);
  };

  return (
    <AppView>
      <ScrollingContentView
        isStack={true}
        refreshControl={<AppRefreshControl refreshing={refreshing} enabled={false} />}>
        <ListSubheader>Voyage</ListSubheader>
        <PaddedContentView padTop={true} padBottom={false}>
          <PrimaryActionButton
            testID={'reloadFromServer-button'}
            buttonText={'Reload From Server'}
            onPress={reloadClientConfig}
            buttonColor={theme.colors.twitarrNeutralButton}
          />
        </PaddedContentView>
        {!isSchedApiKeyLoading && (
          <CruiseSettingsForm onSubmit={onSubmit} initialValues={initialValues} schedApiKeyDisabled={!hasAccount} />
        )}
        <ListSubheader>Pre-Registration</ListSubheader>
        <PaddedContentView padTop={true}>
          <PrimaryActionButton
            testID={'cruisePreRegistration-button'}
            buttonText={preRegistrationMode ? 'Disable' : 'Enable'}
            onPress={togglePreRegistrationMode}
            buttonColor={theme.colors.twitarrNeutralButton}
          />
        </PaddedContentView>
        <FormSection title={'Client'}>
          <SwitchRow
            testID={'dismissMinAccessWarning-switch'}
            label={'Hide Maintenance Mode Warning'}
            onValueChange={handleDismissMinAccessWarning}
            value={dismissMinAccessWarning}
            helperText={'Hide the banner shown when the server has a minimum access level restriction.'}
          />
        </FormSection>
      </ScrollingContentView>
    </AppView>
  );
};
