import {EventType} from '#src/Enums/EventType';
import {getOrganizerEditEventID} from '#src/Libraries/Performer/PerformerEvents';
import type {EventData, PerformerData} from '#src/Structs/ControllerStructs';

const event = (eventID: string, eventType: string, isOfficialPerformer = false) =>
  ({eventID, eventType, performers: [{name: 'Someone', isOfficialPerformer}]}) as EventData;

const performer = (...events: EventData[]): PerformerData => ({
  header: {id: 'p1', name: 'Host', isOfficialPerformer: false},
  yearsAttended: [],
  scrapedEventRefs: [],
  events,
});

describe('getOrganizerEditEventID', () => {
  it('is undefined for a profile on no events', () => {
    expect(getOrganizerEditEventID(performer())).toBeUndefined();
  });

  it('takes a shadow event or a workshop', () => {
    expect(getOrganizerEditEventID(performer(event('e1', EventType.shadow)))).toBe('e1');
    expect(getOrganizerEditEventID(performer(event('e1', EventType.workshop)))).toBe('e1');
  });

  it('skips events that Swiftarr refuses', () => {
    const events = [event('e1', EventType.party), event('e2', EventType.shadow, true), event('e3', EventType.shadow)];
    expect(getOrganizerEditEventID(performer(...events))).toBe('e3');
    expect(getOrganizerEditEventID(performer(...events.slice(0, 2)))).toBeUndefined();
  });
});
