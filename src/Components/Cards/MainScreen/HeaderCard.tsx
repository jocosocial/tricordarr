import React from 'react';
import {Card} from 'react-native-paper';

import {MainImageCardCover} from '#src/Components/Cards/MainScreen/MainImageCardCover';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTime} from '#src/Context/Contexts/TimeContext';

/**
 * Card for the main screen.
 * Thought about making the date that it displays honor the server's day boundary hour, but that
 * feels kinda weird upon reflection. Flipping the view is convenience, but saying its "Wednesday"
 * when it is in fact not "Wednesday" doesn't feel right.
 */
export const HeaderCard = () => {
  const {commonStyles} = useStyles();
  const {hourlyUpdatingDate} = useTime();

  const options: Intl.DateTimeFormatOptions = {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  };
  const formattedDate = hourlyUpdatingDate.toLocaleString('en-US', options);

  return (
    <Card>
      <MainImageCardCover />
      <Card.Title
        titleNumberOfLines={0}
        titleVariant={'bodyLarge'}
        titleStyle={[commonStyles.bold]}
        title={formattedDate}
      />
    </Card>
  );
};
