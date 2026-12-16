import type {FormikHelpers} from 'formik';
import React, {useCallback, useEffect, useState} from 'react';
import {View} from 'react-native';
import {Text} from 'react-native-paper';
import {Item} from 'react-navigation-header-buttons';

import {MaterialHeaderButtons} from '#src/Components/Buttons/MaterialHeaderButtons';
import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormSection} from '#src/Components/Forms/FormSection';
import {TimeSettingsForm} from '#src/Components/Forms/Settings/TimeSettingsForm';
import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useCruise} from '#src/Context/Contexts/CruiseContext';
import {AppIcons} from '#src/Enums/Icons';
import {useDismissTimezoneWarning} from '#src/Hooks/Time/useDismissTimezoneWarning';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import {useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {TimeSettingsFormValues} from '#src/Types/FormValues';

/**
 * Registered both under the Settings destination's stack (Account > Settings > Time) and directly
 * under CommonScreens (pushed in-place from wherever a time zone warning is shown), so this
 * intentionally avoids a navigation prop typed to either specific stack's param list.
 */
export const TimeSettingsScreen = () => {
  const navigation = useCommonStack();
  const openPath = useOpenPath();
  const {appConfig, updateAppConfig} = useConfig();
  const [forceShowTimezoneWarning, setForceShowTimezoneWarning] = useState(appConfig.forceShowTimezoneWarning);
  const [silenceTimezoneWarnings, setSilenceTimezoneWarnings] = useState(appConfig.silenceTimezoneWarnings);
  // Only show the snooze while it is still in the future.
  const snoozeUntil =
    appConfig.timezoneWarningSnoozeUntil && appConfig.timezoneWarningSnoozeUntil > Date.now()
      ? new Date(appConfig.timezoneWarningSnoozeUntil)
      : undefined;
  const {cruiseDayToday, adjustedCruiseDayToday, cruiseDayIndex, adjustedCruiseDayIndex} = useCruise();

  const onSubmit = (values: TimeSettingsFormValues, helpers: FormikHelpers<TimeSettingsFormValues>) => {
    updateAppConfig({
      manualTimeOffset: Number(values.manualTimeOffset),
    });
    helpers.setSubmitting(false);
  };

  const promptDismissTimezoneWarning = useDismissTimezoneWarning({
    onToday: () => setForceShowTimezoneWarning(false),
    onPermanent: () => {
      setSilenceTimezoneWarnings(true);
      setForceShowTimezoneWarning(false);
    },
  });

  /**
   * Turning silence on asks whether to hide the warnings for today or permanently; turning it off
   * re-enables them immediately and clears any snooze.
   */
  const toggleSilenceTimezoneWarnings = () => {
    if (!silenceTimezoneWarnings) {
      promptDismissTimezoneWarning();
      return;
    }
    updateAppConfig({
      silenceTimezoneWarnings: false,
      timezoneWarningSnoozeUntil: undefined,
    });
    setSilenceTimezoneWarnings(false);
  };

  const toggleForceShowTimezoneWarning = () => {
    const newValue = !forceShowTimezoneWarning;
    updateAppConfig({
      forceShowTimezoneWarning: newValue,
      // Forcing the warning on also lifts any snooze or silence, which would hide it.
      ...(newValue ? {timezoneWarningSnoozeUntil: undefined, silenceTimezoneWarnings: false} : {}),
    });
    setForceShowTimezoneWarning(newValue);
    if (newValue) {
      setSilenceTimezoneWarnings(false);
    }
  };

  const getNavButtons = useCallback(() => {
    return (
      <View>
        <MaterialHeaderButtons>
          <Item
            title={'Help'}
            iconName={AppIcons.help}
            onPress={() => {
              openPath(AppPaths.timeZoneHelp());
            }}
          />
        </MaterialHeaderButtons>
      </View>
    );
  }, [openPath]);

  useEffect(() => {
    navigation.setOptions({
      headerRight: getNavButtons,
    });
  }, [getNavButtons, navigation]);

  const initialValues: TimeSettingsFormValues = {manualTimeOffset: appConfig.manualTimeOffset.toString()};
  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <ListSection>
          <ListSubheader>Offset</ListSubheader>
        </ListSection>
        <TimeSettingsForm onSubmit={onSubmit} initialValues={initialValues} />
        <FormSection title={'Warnings'}>
          <SwitchRow
            testID={'silenceTimezoneWarnings-switch'}
            label={'Silence Timezone Warnings'}
            onValueChange={toggleSilenceTimezoneWarnings}
            value={silenceTimezoneWarnings}
            helperText={'Hide timezone warnings throughout the app.'}
          />
          {snoozeUntil && (
            <Text>
              Dismissed for today. Warnings resume <RelativeTimeTag date={snoozeUntil} />.
            </Text>
          )}
        </FormSection>
        {appConfig.enableDeveloperOptions && (
          <>
            <ListSubheader>Date Internals</ListSubheader>
            <DataFieldListItem title={'Cruise Day Today'} description={cruiseDayToday.toString()} />
            <DataFieldListItem title={'Adjusted Cruise Day Today'} description={adjustedCruiseDayToday.toString()} />
            <DataFieldListItem title={'Cruise Day Index'} description={cruiseDayIndex.toString()} />
            <DataFieldListItem title={'Adjusted Cruise Day Index'} description={adjustedCruiseDayIndex.toString()} />
            <FormSection title={'Developer Options'}>
              <SwitchRow
                testID={'forceShowTimezoneWarning-switch'}
                label={'Force Show Timezone Warning'}
                onValueChange={toggleForceShowTimezoneWarning}
                value={forceShowTimezoneWarning}
                helperText={
                  'Always show the timezone warning throughout schedule, event, LFG, and private event screens.'
                }
                disabled={appConfig.silenceTimezoneWarnings}
              />
            </FormSection>
          </>
        )}
      </ScrollingContentView>
    </AppView>
  );
};
