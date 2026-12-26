import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTodayCardsShownContext} from '#src/Context/Contexts/TodayCardsShownContext';
import {useDismissTimezoneWarning} from '#src/Hooks/Time/useDismissTimezoneWarning';
import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';

interface TodayTimezoneWarningCardInnerProps {
  /** Replaces the real dismiss flow, for the Today card gallery. */
  onDismiss?: () => void;
}

/**
 * Body of the time zone warning card. Tapping it opens the time zone details.
 */
export const TodayTimezoneWarningCardInner = ({onDismiss}: TodayTimezoneWarningCardInnerProps) => {
  const {commonStyles} = useStyles();
  const openDestination = useOpenDestination();
  const handleDismiss = useDismissTimezoneWarning();

  const onPress = () => openDestination('time');

  return (
    <TodayCard
      title={'Time Zone Warning'}
      style={commonStyles.twitarrNegative}
      color={commonStyles.onTwitarrButton.color}
      onPress={onPress}
      onDismiss={onDismiss ?? handleDismiss}
      dismissTestID={'timezoneWarningCardDismiss'}>
      <Text style={commonStyles.onTwitarrButton}>
        Your device and the server appear to be in different time zones. Tap this card to view more information.
        Remember that the ship clocks are right and Twitarr can be wrong.
      </Text>
    </TodayCard>
  );
};

/**
 * The Today card warning that the device and server disagree on the time zone. Renders nothing while they agree.
 */
export const TodayTimezoneWarningCard = () => {
  const shown = useTodayCardsShownContext()?.timezoneWarning;

  if (!shown) {
    return null;
  }

  return <TodayTimezoneWarningCardInner />;
};
