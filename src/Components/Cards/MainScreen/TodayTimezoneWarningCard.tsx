import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTime} from '#src/Context/Contexts/TimeContext';
import {AppIcons} from '#src/Enums/Icons';
import {useDismissTimezoneWarning} from '#src/Hooks/Time/useDismissTimezoneWarning';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

/**
 * Body of the time zone warning card. Tapping it opens the time zone details.
 */
const TodayTimezoneWarningCardInner = () => {
  const {commonStyles} = useStyles();
  const navigation = useCommonStack();
  const handleDismiss = useDismissTimezoneWarning();

  const onPress = () => navigation.push(CommonStackComponents.mainTimeZoneScreen);

  return (
    <TodayCard
      title={'Time Zone Warning'}
      style={commonStyles.twitarrNegative}
      color={commonStyles.onTwitarrButton.color}
      onPress={onPress}
      onDismiss={handleDismiss}
      dismissTestID={'timezoneWarningCardDismiss'}>
      <Text style={commonStyles.onTwitarrButton}>
        Your device and the server appear to be in different time zones. Tap this card to view more information.
        Remember that the ship clocks are right and Twitarr can be wrong. Tap the{' '}
        <AppIcon icon={AppIcons.dismissCard} small={true} color={commonStyles.onTwitarrButton.color} /> in the upper
        right to dismiss this card.
      </Text>
    </TodayCard>
  );
};

/**
 * The Today card warning that the device and server disagree on the time zone. Renders nothing while they agree.
 */
export const TodayTimezoneWarningCard = () => {
  const {showTimeZoneWarning} = useTime();

  if (!showTimeZoneWarning) {
    return null;
  }

  return <TodayTimezoneWarningCardInner />;
};
