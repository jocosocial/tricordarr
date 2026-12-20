import React, {useCallback} from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {PreRegistrationListItem} from '#src/Components/Lists/Items/PreRegistrationListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {useConfig} from '#src/Context/Contexts/ConfigContext';
import {usePreRegistration} from '#src/Context/Contexts/PreRegistrationContext';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';
import {alertDismissTodayCard} from '#src/Libraries/Alerts/SettingsAlerts';

interface TodayWelcomeAboardCardInnerProps {
  /** Replaces the real dismiss flow, for the Today card gallery. */
  onDismiss?: () => void;
}

/**
 * Body of the welcome card: where to start once all features are enabled.
 */
export const TodayWelcomeAboardCardInner = ({onDismiss}: TodayWelcomeAboardCardInnerProps) => {
  const {commonStyles} = useStyles();
  const {updateAppConfig} = useConfig();
  const openDestination = useOpenDestination();

  const handleDismiss = useCallback(() => {
    alertDismissTodayCard('Welcome Aboard', () => updateAppConfig({dismissWelcomeAboard: true}));
  }, [updateAppConfig]);

  return (
    <TodayCard
      title={'Welcome Aboard!'}
      style={commonStyles.twitarrPositive}
      color={commonStyles.onTwitarrButton.color}
      onDismiss={onDismiss ?? handleDismiss}
      dismissTestID={'todayWelcomeAboardCardDismiss'}>
      <Text style={commonStyles.onTwitarrButton}>
        All features are now enabled. If you're not sure where to start, check out the Help Manual below or in the
        drawer menu <AppIcon icon={AppIcons.drawer} small={true} color={commonStyles.onTwitarrButton.color} /> in the
        upper left.
      </Text>
      <ListSection>
        <PreRegistrationListItem
          title={'Help Manual'}
          iconName={AppIcons.help}
          onPress={() => openDestination('help')}
        />
      </ListSection>
      <Text style={commonStyles.onTwitarrButton}>
        If you haven't already and wish to create a user profile for youself, you can do that below or by tapping the
        avatar image in the upper right and selecting "Your Profile".
      </Text>
      <ListSection>
        <PreRegistrationListItem
          title={'Setup Your Profile'}
          iconName={AppIcons.profile}
          onPress={() => openDestination('profile')}
        />
      </ListSection>
      <Text style={commonStyles.onTwitarrButton}>
        Have fun! Tap the{' '}
        <AppIcon icon={AppIcons.dismissCard} small={true} color={commonStyles.onTwitarrButton.color} /> in the upper
        right to permanently dismiss this card.
      </Text>
    </TodayCard>
  );
};

/**
 * The Today card welcoming users once pre-registration ends. Renders nothing in pre-registration or once dismissed.
 */
export const TodayWelcomeAboardCard = () => {
  const {preRegistrationMode} = usePreRegistration();
  const {appConfig} = useConfig();

  if (preRegistrationMode || appConfig.dismissWelcomeAboard) {
    return null;
  }

  return <TodayWelcomeAboardCardInner />;
};
