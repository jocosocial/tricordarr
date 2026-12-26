import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';

import {EventCard} from '#src/Components/Cards/Schedule/EventCard';
import {GroupHeading} from '#src/Components/Lists/RowGroup';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {useOpenPath} from '#src/Hooks/UI/useOpenPath';
import {AppPaths} from '#src/Libraries/AppPaths';
import type {EventData} from '#src/Structs/ControllerStructs';

interface PerformerEventsCardProps {
  events: EventData[];
}

/** The events the performer hosts, as schedule cards under a group heading. Nothing when there are none. */
export const PerformerEventsCard = ({events}: PerformerEventsCardProps) => {
  const {commonStyles, styleDefaults} = useStyles();
  const openPath = useOpenPath();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        group: {
          ...commonStyles.marginHorizontalSmall,
          marginVertical: styleDefaults.marginSize / 2,
        },
        cards: {
          ...commonStyles.gapSmall,
        },
      }),
    [commonStyles, styleDefaults.marginSize],
  );

  if (events.length === 0) {
    return null;
  }

  return (
    <View style={styles.group}>
      <GroupHeading title={'Hosted Events'} />
      <View style={styles.cards}>
        {events.map(event => (
          <EventCard
            key={event.eventID}
            eventData={event}
            showDay={true}
            onPress={() => openPath(AppPaths.event(event.eventID))}
          />
        ))}
      </View>
    </View>
  );
};
