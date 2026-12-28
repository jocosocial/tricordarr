import {useAppState} from '@react-native-community/hooks';
import React, {useCallback, useEffect, useMemo, useState} from 'react';
import {StyleSheet} from 'react-native';
// @ts-ignore
import {BatteryOptEnabled, RequestDisableOptimization} from 'react-native-battery-optimization-check';
import {Text} from 'react-native-paper';

import {PrimaryActionButton} from '#src/Components/Buttons/PrimaryActionButton';
import {FormSection} from '#src/Components/Forms/FormSection';
import {HelperText} from '#src/Components/Text/HelperText';
import {useAppTheme} from '#src/Context/Contexts/ThemeContext';
import {createLogger} from '#src/Libraries/Logger';
import {isAndroid} from '#src/Libraries/Platform/Detection';

const logger = createLogger('BatteryOptimizationSettingsView.tsx');

const BatteryOptimizationSettingsViewInternal = () => {
  const {theme} = useAppTheme();
  const [optEnabled, setOptEnabled] = useState(false);
  const appStateVisible = useAppState();
  // Paper pads helper text sideways, which would indent it past the paragraph above.
  const helperStyle = useMemo(
    () => StyleSheet.create({text: {color: theme.colors.onBackground, paddingHorizontal: 0}}).text,
    [theme.colors.onBackground],
  );

  const checkOptimization = useCallback(() => {
    BatteryOptEnabled().then((result: boolean) => {
      setOptEnabled(result);
    });
    setOptEnabled(false);
  }, []);

  useEffect(() => {
    if (appStateVisible === 'active') {
      checkOptimization();
    }
  }, [appStateVisible, checkOptimization]);

  return (
    <FormSection title={'Battery Optimization'}>
      <Text>
        You can disable Battery Optimization here to potentially get more reliable notifications. Press the button
        below, then select "Allow" in the dialog that appears.
      </Text>
      <PrimaryActionButton
        testID={'batteryOptimization-button'}
        buttonText={optEnabled ? 'Disable Optimization' : 'Already disabled'}
        buttonColor={theme.colors.twitarrNeutralButton}
        onPress={() => {
          RequestDisableOptimization();
          logger.info('Battery optimization disabled - feature temporarily unavailable');
        }}
        disabled={!optEnabled}
      />
      <HelperText type={'info'} style={helperStyle}>
        Warning: this may cause the app to consume more battery. You can always change this setting by long-pressing the
        app's icon on your home screen and selecting "App Info", then "App battery usage".
      </HelperText>
    </FormSection>
  );
};

/**
 * The control for exempting the app from Android's battery optimization, as a group of its own. Renders nothing
 * elsewhere, since other platforms have no such setting.
 */
export const BatteryOptimizationSettingsView = () => {
  if (!isAndroid) {
    return null;
  }
  return <BatteryOptimizationSettingsViewInternal />;
};
