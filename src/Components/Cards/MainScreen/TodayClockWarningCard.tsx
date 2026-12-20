import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTime} from '#src/Context/Contexts/TimeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useDismissTimezoneWarning} from '#src/Hooks/Time/useDismissTimezoneWarning';
import {useOpenDestination} from '#src/Hooks/UI/useOpenDestination';
import {getClockWarningMessage} from '#src/Libraries/Time/ClockSkew';

/**
 * Body of the device clock warning card. Tapping it opens the time zone details, which show the measured difference.
 */
const TodayClockWarningCardInner = ({clockSkewMs}: {clockSkewMs: number}) => {
  const {commonStyles} = useStyles();
  const openDestination = useOpenDestination();
  const handleDismiss = useDismissTimezoneWarning();

  return (
    <TodayCard
      title={'Device Clock Warning'}
      style={commonStyles.twitarrNegative}
      color={commonStyles.onTwitarrButton.color}
      onPress={() => openDestination('time')}
      onDismiss={handleDismiss}
      dismissTestID={'clockWarningCardDismiss'}>
      <Text style={commonStyles.onTwitarrButton}>
        {getClockWarningMessage(clockSkewMs)} Tap the{' '}
        <AppIcon icon={AppIcons.dismissCard} small={true} color={commonStyles.onTwitarrButton.color} /> in the upper
        right to dismiss this card.
      </Text>
    </TodayCard>
  );
};

/**
 * The Today card warning that the device clock is wrong, as distinct from its time zone. Renders nothing while the
 * clock agrees with the server to within a few minutes.
 */
export const TodayClockWarningCard = () => {
  const {showClockWarning, clockSkewMs} = useTime();

  if (!showClockWarning || clockSkewMs === undefined) {
    return null;
  }

  return <TodayClockWarningCardInner clockSkewMs={clockSkewMs} />;
};
