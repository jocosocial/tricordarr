import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {AppIcon} from '#src/Components/Icons/AppIcon';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {AppIcons} from '#src/Enums/Icons';
import {useDismissTimezoneWarning} from '#src/Hooks/Time/useDismissTimezoneWarning';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';

export const TimezoneWarningCard = () => {
  const {commonStyles} = useStyles();
  const navigation = useCommonStack();

  const onPress = () => navigation.push(CommonStackComponents.mainTimeZoneScreen);

  const handleDismiss = useDismissTimezoneWarning();

  return (
    <TodayCard
      title={'Time Zone Warning'}
      tone={'negative'}
      onPress={onPress}
      onDismiss={handleDismiss}
      dismissTestID={'timezoneWarningCardDismiss'}>
      <Text style={[commonStyles.onTwitarrButton]}>
        Your device and the server appear to be in different time zones. Tap this card to view more information.
        Remember that the ship clocks are right and Twitarr can be wrong. Tap the{' '}
        <AppIcon icon={AppIcons.dismissCard} small={true} color={commonStyles.onTwitarrButton.color} /> in the upper
        right to dismiss this card.
      </Text>
    </TodayCard>
  );
};
