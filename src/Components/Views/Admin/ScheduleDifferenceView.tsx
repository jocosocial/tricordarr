import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {Text} from 'react-native-paper';

import {DataFieldListItem} from '#src/Components/Lists/Items/DataFieldListItem';
import {ListSection} from '#src/Components/Lists/ListSection';
import {ListSubheader} from '#src/Components/Lists/ListSubheader';
import {useStyles} from '#src/Context/Contexts/StyleContext';
import {getEventTimeString} from '#src/Libraries/DateTime';
import type {EventMinorChangeData, EventUpdateDifferenceData} from '#src/Structs/AdminControllerStructs';
import type {EventData} from '#src/Structs/ControllerStructs';

/**
 * The heading of one category, with how many changes are in it.
 */
const SectionHeader = ({title, count}: {title: string; count: number}) => (
  <ListSection>
    <ListSubheader>{`${title} (${count})`}</ListSubheader>
  </ListSection>
);

/**
 * Stands in for the rows of a category that has no changes, when empty categories are shown.
 */
const EmptySectionNote = () => {
  const {commonStyles} = useStyles();
  const styles = useMemo(
    () =>
      StyleSheet.create({
        note: {
          ...commonStyles.paddingHorizontalSmall,
          ...commonStyles.paddingVerticalSmall,
          ...commonStyles.onSurfaceVariant,
        },
      }),
    [commonStyles],
  );
  return <Text style={styles.note}>None</Text>;
};

/**
 * A titled list of the events in one category of a schedule update. An empty category renders nothing,
 * or just its heading and a "None" note when `showEmpty` is set.
 */
const EventChangeList = ({title, events, showEmpty}: {title: string; events: EventData[]; showEmpty: boolean}) => {
  if (!events.length) {
    return showEmpty ? (
      <>
        <SectionHeader title={title} count={0} />
        <EmptySectionNote />
      </>
    ) : null;
  }
  return (
    <>
      <SectionHeader title={title} count={events.length} />
      {events.map(event => (
        <DataFieldListItem
          key={event.eventID}
          title={event.title}
          description={`${event.location} · ${getEventTimeString(event.startTime, event.timeZoneID)}`}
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
        {`${change.event.location} · ${getEventTimeString(change.event.startTime, change.event.timeZoneID)}`}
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
 *
 * Categories with no changes are left out unless `showEmptySections` is set, which shows every category
 * so a log entry with nothing in it still has the layout of one that does.
 */
export const ScheduleDifferenceView = ({
  diff,
  showEmptySections = false,
}: {
  diff: EventUpdateDifferenceData;
  showEmptySections?: boolean;
}) => {
  return (
    <>
      <EventChangeList title={'Created'} events={diff.createdEvents} showEmpty={showEmptySections} />
      <EventChangeList title={'Deleted'} events={diff.deletedEvents} showEmpty={showEmptySections} />
      <EventChangeList title={'Time Changes'} events={diff.timeChangeEvents} showEmpty={showEmptySections} />
      <EventChangeList title={'Location Changes'} events={diff.locationChangeEvents} showEmpty={showEmptySections} />
      {diff.minorChanges ? (
        diff.minorChanges.length ? (
          <>
            <SectionHeader title={'Minor Changes'} count={diff.minorChanges.length} />
            {diff.minorChanges.map(change => (
              <EventMinorChangeItem key={change.event.eventID} change={change} />
            ))}
          </>
        ) : (
          <EventChangeList title={'Minor Changes'} events={[]} showEmpty={showEmptySections} />
        )
      ) : (
        <EventChangeList title={'Minor Changes'} events={diff.minorChangeEvents} showEmpty={showEmptySections} />
      )}
    </>
  );
};
