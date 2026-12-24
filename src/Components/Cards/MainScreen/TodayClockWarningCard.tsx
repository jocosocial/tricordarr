import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTodayCardsShownContext} from '#src/Context/Contexts/TodayCardsShownContext';
import {useDismissTimezoneWarning} from '#src/Hooks/Time/useDismissTimezoneWarning';
import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';
import {getClockWarningMessage} from '#src/Libraries/Time/ClockSkew';

interface TodayClockWarningCardInnerProps {
  clockSkewMs: number;
  /** Replaces the real dismiss flow, for the Today card gallery. */
  onDismiss?: () => void;
}

/**
 * Body of the device clock warning card. Tapping it opens the time zone details, which show the measured difference.
 */
export const TodayClockWarningCardInner = ({clockSkewMs, onDismiss}: TodayClockWarningCardInnerProps) => {
  const {commonStyles} = useStyles();
  const openDestination = useOpenDestination();
  const handleDismiss = useDismissTimezoneWarning();

  return (
    <TodayCard
      title={'Device Clock Warning'}
      style={commonStyles.twitarrNegative}
      color={commonStyles.onTwitarrButton.color}
      onPress={() => openDestination('time')}
      onDismiss={onDismiss ?? handleDismiss}
      dismissTestID={'clockWarningCardDismiss'}>
      <Text style={commonStyles.onTwitarrButton}>{getClockWarningMessage(clockSkewMs)}</Text>
    </TodayCard>
  );
};

/**
 * The Today card warning that the device clock is wrong, as distinct from its time zone. Renders nothing while the
 * clock agrees with the server to within a few minutes.
 */
export const TodayClockWarningCard = () => {
  const shown = useTodayCardsShownContext()?.clockWarning;

  if (!shown) {
    return null;
  }

  return <TodayClockWarningCardInner clockSkewMs={shown.clockSkewMs} />;
};
