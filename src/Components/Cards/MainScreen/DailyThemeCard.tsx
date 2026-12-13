import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {APIImage} from '#src/Components/Images/APIImage';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {DailyThemeData} from '#src/Structs/ControllerStructs';

interface DailyThemeCardProps {
  dailyTheme: DailyThemeData;
  cardTitle?: string;
  /** Shows the dismiss X when provided. */
  onDismiss?: () => void;
}

/**
 * A card to display the daily theme object as returned from the API. If no object then no theme.
 * The site UI invents some themes for days that don't have them.
 */
export const DailyThemeCard = (props: DailyThemeCardProps) => {
  const {commonStyles} = useStyles();
  const commonNavigation = useCommonStack();

  const onPress = () => {
    commonNavigation.push(CommonStackComponents.dailyThemeScreen, {
      cruiseDay: props.dailyTheme.cruiseDay,
    });
  };

  return (
    <TodayCard
      title={props.cardTitle || "Today's Theme:"}
      subtitle={props.dailyTheme.title}
      style={commonStyles.twitarrNeutral}
      color={commonStyles.onTwitarrButton.color}
      onPress={onPress}
      onDismiss={props.onDismiss}
      dismissTestID={'todayDailyThemeCardDismiss'}
      footer={props.dailyTheme.image ? <APIImage path={props.dailyTheme.image} mode={'cardcover'} /> : undefined}>
      <Text style={commonStyles.onTwitarrButton}>{props.dailyTheme.info}</Text>
    </TodayCard>
  );
};
