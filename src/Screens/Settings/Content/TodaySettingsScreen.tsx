import React from 'react';
import {Text} from 'react-native-paper';

import {SwitchRow} from '#src/Components/Forms/Fields/SwitchRow';
import {FormSection} from '#src/Components/Forms/FormSection';
import {RelativeTimeTag} from '#src/Components/Text/Tags/RelativeTimeTag';
import {AppView} from '#src/Components/Views/AppView';
import {ScrollingContentView} from '#src/Components/Views/Content/ScrollingContentView';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {useDismissMinAccessWarning} from '#src/Hooks/Account/useDismissMinAccessWarning';
import {useTodaySettings} from '#src/Hooks/Account/useTodaySettings';
import {useDismissTimezoneWarning} from '#src/Hooks/Time/useDismissTimezoneWarning';
import {TODAY_CARDS} from '#src/Libraries/TodayCards';

/**
 * Switches for each card on the Today screen, the inverse of the X on the card itself. The welcome card, time zone
 * warnings and maintenance mode banner already had settings elsewhere, so those switches are duplicates of ones
 * on Time Settings and Cruise Settings and change the same values.
 */
export const TodaySettingsScreen = () => {
  const {appConfig, updateAppConfig} = useConfig();
  const {today, canEdit, setCardShown} = useTodaySettings();
  const {dismissMinAccessWarning, setDismissMinAccessWarning} = useDismissMinAccessWarning();
  const promptDismissTimezoneWarning = useDismissTimezoneWarning();
  const now = Date.now();
  const timezoneSnoozed =
    appConfig.timezoneWarningSnoozeUntil !== undefined && appConfig.timezoneWarningSnoozeUntil > now;

  /**
   * Turning the warnings off asks whether that is for today or for good; turning them on lifts any snooze.
   */
  const toggleTimezoneWarnings = () => {
    if (!appConfig.silenceTimezoneWarnings) {
      promptDismissTimezoneWarning();
      return;
    }
    updateAppConfig({silenceTimezoneWarnings: false, timezoneWarningSnoozeUntil: undefined});
  };

  return (
    <AppView>
      <ScrollingContentView isStack={true}>
        <FormSection title={'Cards'}>
          {TODAY_CARDS.map(card => {
            const snoozedUntil = today.snoozedUntil[card.key];
            const snoozed = !today.hidden[card.key] && snoozedUntil !== undefined && snoozedUntil > now;
            return (
              <React.Fragment key={card.key}>
                <SwitchRow
                  testID={`todayCard-${card.key}-switch`}
                  label={card.title}
                  value={!today.hidden[card.key] && !snoozed}
                  onValueChange={value => setCardShown(card.key, value)}
                  helperText={card.description}
                  disabled={!canEdit}
                />
                {snoozed && (
                  <Text>
                    Hidden for today. Returns <RelativeTimeTag date={new Date(snoozedUntil)} />.
                  </Text>
                )}
              </React.Fragment>
            );
          })}
          <SwitchRow
            testID={'todayCard-welcomeAboard-switch'}
            label={'Welcome Aboard'}
            value={!appConfig.dismissWelcomeAboard}
            onValueChange={value => updateAppConfig({dismissWelcomeAboard: !value})}
            helperText={'The introduction to the app, shown once registration is open.'}
          />
        </FormSection>
        <FormSection title={'Warnings'}>
          <SwitchRow
            testID={'todayCard-timezoneWarning-switch'}
            label={'Time Zone Warnings'}
            value={!appConfig.silenceTimezoneWarnings && !timezoneSnoozed}
            onValueChange={toggleTimezoneWarnings}
            helperText={
              'Warn when this device and the server are in different time zones. Also on the Time settings screen.'
            }
          />
          {timezoneSnoozed && appConfig.timezoneWarningSnoozeUntil !== undefined && (
            <Text>
              Hidden for today. Warnings resume{' '}
              <RelativeTimeTag date={new Date(appConfig.timezoneWarningSnoozeUntil)} />.
            </Text>
          )}
          <SwitchRow
            testID={'todayCard-maintenanceWarning-switch'}
            label={'Maintenance Mode Warning'}
            value={!dismissMinAccessWarning}
            onValueChange={value => setDismissMinAccessWarning(!value)}
            helperText={
              'Show the banner when the server has a minimum access level restriction. Also on the Cruise Settings screen.'
            }
          />
        </FormSection>
      </ScrollingContentView>
    </AppView>
  );
};
