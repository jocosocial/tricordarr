import React, {useMemo} from 'react';
import {StyleSheet} from 'react-native';

import {BaseWarningView} from '#src/Components/Views/Warnings/BaseWarningView';
import {useClientSettings} from '#src/Context/Contexts/ClientSettingsContext';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {UserAccessLevelHelpers} from '#src/Helpers/Enums/UserAccessLevelHelpers';
import {useDismissMinAccessWarning} from '#src/Hooks/Account/useDismissMinAccessWarning';
import {alertDismissMinAccessWarning} from '#src/Libraries/Alerts/SettingsAlerts';

/**
 * Banner shown app-wide when the server currently requires a minimum access level to log in.
 * Mirrors the Site UI's maintenance-mode warning (trunk.html / TrunkContext.minAccessLevel).
 * Dismissal is stored with the account; re-enable it from Settings > Developer > Cruise Settings.
 */
export const MinAccessLevelWarningView = () => {
  const {isAccessRestricted, minAccessLevel} = useClientSettings();
  const {dismissMinAccessWarning, setDismissMinAccessWarning} = useDismissMinAccessWarning();
  const {theme} = useAppTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          backgroundColor: theme.colors.warningBannerBackground,
        },
        text: {
          color: theme.colors.onWarningBannerBackground,
        },
      }),
    [theme.colors.warningBannerBackground, theme.colors.onWarningBannerBackground],
  );

  if (!isAccessRestricted || dismissMinAccessWarning) {
    return null;
  }

  return (
    <BaseWarningView
      variant={'neutral'}
      title={'Maintenance Mode'}
      message={`Only ${UserAccessLevelHelpers.getLabel(minAccessLevel)} users and above may log in.`}
      containerStyle={styles.container}
      titleStyle={styles.text}
      messageStyle={styles.text}
      onDismiss={() => alertDismissMinAccessWarning(() => setDismissMinAccessWarning(true))}
      dismissIconColor={theme.colors.onWarningBannerBackground}
    />
  );
};
