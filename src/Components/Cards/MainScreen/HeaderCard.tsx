import moment from 'moment-timezone';
import React from 'react';
import {Card} from 'react-native-paper';

import {MainImageCardCover} from '#src/Components/Cards/MainScreen/MainImageCardCover';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useTimeZone} from '#src/Hooks/Time/useTimeZone';
import useDateTime from '#src/Libraries/DateTime';

/**
 * Card for the main screen.
 * Thought about making the date that it displays honor the server's day boundary hour, but that
 * feels kinda weird upon reflection. Flipping the view is convenience, but saying its "Wednesday"
 * when it is in fact not "Wednesday" doesn't feel right.
 */
export const HeaderCard = () => {
  const {commonStyles} = useStyles();
  // Every minute, not every hour, so the date turns over at ship midnight in a half-hour zone too.
  const now = useDateTime('minute');
  const {tzAtTime} = useTimeZone();

  // The ship's calendar date, not the device's: a phone left on its home zone would name the wrong day.
  const formattedDate = moment(now).tz(tzAtTime(now)).format('dddd, MMMM D');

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
