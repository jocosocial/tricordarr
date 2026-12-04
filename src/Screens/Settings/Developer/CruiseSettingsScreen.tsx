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
import {useDisablePreRegistration} from '#src/Hooks/Onboarding/useDisablePreRegistration';
import {useServerProfile} from '#src/Hooks/Server/useServerProfile';
import {createLogger} from '#src/Libraries/Logger';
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

  const initialValues: CruiseSettingsFormValues = {
    portTimeZoneID: serverProfile.portTimeZoneID,
    cruiseLength: serverProfile.cruiseLength.toString(),
    startDate: serverProfile.cruiseStartDate,
    schedBaseUrl: serverProfile.schedBaseUrl,
    shipCode: serverProfile.shipCode,
  };

  const onSubmit = (values: CruiseSettingsFormValues, helpers: FormikHelpers<CruiseSettingsFormValues>) => {
    let startDate = values.startDate;
    startDate.setHours(0);
    startDate.setMinutes(0);
    startDate.setSeconds(0);
    startDate.setMilliseconds(0);
    const y = startDate.getFullYear();
    const m = String(startDate.getMonth() + 1).padStart(2, '0');
    const d = String(startDate.getDate()).padStart(2, '0');
    updateServerProfile({
      portTimeZoneID: values.portTimeZoneID,
      cruiseLength: Number(values.cruiseLength),
      cruiseStartDateStr: `${y}-${m}-${d}`,
      schedBaseUrl: values.schedBaseUrl,
      shipCode: values.shipCode,
    });
    helpers.setSubmitting(false);
    helpers.resetForm({
      values: {
        portTimeZoneID: values.portTimeZoneID,
        cruiseLength: values.cruiseLength,
        startDate: values.startDate,
        schedBaseUrl: values.schedBaseUrl,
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
        <CruiseSettingsForm onSubmit={onSubmit} initialValues={initialValues} />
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
