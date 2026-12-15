import React from 'react';
import {Text} from 'react-native-paper';

import {TodayCard} from '#src/Components/Cards/TodayCard';
import {APIImage} from '#src/Components/Images/APIImage';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {CommonStackComponents, useCommonStack} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import type {DailyThemeData} from '#src/Structs/ControllerStructs';

interface DailyThemeCardProps {
  /** A saved theme, or a proposed one from the schedule, which has no ID or image. */
  dailyTheme: Pick<DailyThemeData, 'cruiseDay' | 'title' | 'info'> & Partial<Pick<DailyThemeData, 'image'>>;
  cardTitle?: string;
  /** False makes the card inert, for a theme that does not exist yet and so has no screen to open. */
  interactive?: boolean;
  /** Extra line under the theme's info, e.g. what a schedule update would replace. */
  note?: string;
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
      onPress={props.interactive === false ? undefined : onPress}
      onDismiss={props.onDismiss}
      dismissTestID={'todayDailyThemeCardDismiss'}
      footer={props.dailyTheme.image ? <APIImage path={props.dailyTheme.image} mode={'cardcover'} /> : undefined}>
      <Text style={commonStyles.onTwitarrButton}>{props.dailyTheme.info}</Text>
      {props.note && <Text style={commonStyles.onTwitarrButton}>{props.note}</Text>}
    </TodayCard>
  );
};
