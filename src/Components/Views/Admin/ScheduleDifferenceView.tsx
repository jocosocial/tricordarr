import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import type {EventMinorChangeData, EventUpdateDifferenceData} from '#src/Structs/AdminControllerStructs';
import type {EventData} from '#src/Structs/ControllerStructs';

/**
 * A titled list of the events in one category of a schedule update. Renders nothing when the
 * category is empty.
 */
const EventChangeList = ({title, events}: {title: string; events: EventData[]}) => {
  if (!events.length) {
    return null;
  }
  return (
    <>
      <ListSection>
        <ListSubheader>{`${title} (${events.length})`}</ListSubheader>
      </ListSection>
      {events.map(event => (
        <DataFieldListItem
          key={event.eventID}
          title={event.title}
          description={`${event.location} · ${new Date(event.startTime).toLocaleString()}`}
        />
      ))}
    </>
  );
};

/**
 * One event with minor changes: its title and when and where it is, then the old and new value of
 * each field that changed.
 */
const EventMinorChangeItem = ({change}: {change: EventMinorChangeData}) => {
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        item: {
          ...commonStyles.paddingHorizontalSmall,
          ...commonStyles.paddingVerticalSmall,
        },
        title: {
          ...commonStyles.fontSizeDefault,
          ...commonStyles.bold,
          ...commonStyles.onBackground,
        },
        subtitle: {
          ...commonStyles.onSurfaceVariant,
        },
        fieldName: {
          ...commonStyles.bold,
          ...commonStyles.marginTopSmall,
        },
        oldValue: {
          ...commonStyles.onSurfaceVariant,
        },
      }),
    [commonStyles],
  );

  return (
    <View style={styles.item}>
      <Text style={styles.title}>{change.event.title}</Text>
      <Text style={styles.subtitle}>
        {`${change.event.location} · ${new Date(change.event.startTime).toLocaleString()}`}
      </Text>
      {change.changedFields.map(field => (
        <React.Fragment key={field.fieldName}>
          <Text style={styles.fieldName}>{field.fieldName}</Text>
          <Text style={styles.oldValue}>{`Was: ${field.oldValue}`}</Text>
          <Text>{`Now: ${field.newValue}`}</Text>
        </React.Fragment>
      ))}
    </View>
  );
};

/**
 * The events a schedule update would create, delete or change, grouped by kind. Minor changes show
 * each changed field's old and new value when the server provides them (`minorChanges`), and fall
 * back to a plain event list for older log entries and servers that don't.
 */
export const ScheduleDifferenceView = ({diff}: {diff: EventUpdateDifferenceData}) => {
  return (
    <>
      <EventChangeList title={'Created'} events={diff.createdEvents} />
      <EventChangeList title={'Deleted'} events={diff.deletedEvents} />
      <EventChangeList title={'Time Changes'} events={diff.timeChangeEvents} />
      <EventChangeList title={'Location Changes'} events={diff.locationChangeEvents} />
      {diff.minorChanges ? (
        !!diff.minorChanges.length && (
          <>
            <ListSection>
              <ListSubheader>{`Minor Changes (${diff.minorChanges.length})`}</ListSubheader>
            </ListSection>
            {diff.minorChanges.map(change => (
              <EventMinorChangeItem key={change.event.eventID} change={change} />
            ))}
          </>
        )
      ) : (
        <EventChangeList title={'Minor Changes'} events={diff.minorChangeEvents} />
      )}
    </>
  );
};
