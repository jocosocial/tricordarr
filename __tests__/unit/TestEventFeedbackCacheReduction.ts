import {withFeedbackListed, withSubmittedFeedback} from '#src/Libraries/EventFeedback/EventFeedbackCacheReduction';
import type {
  EventData,
  EventFeedbackData,
  EventFeedbackReport,
  EventFeedbackSelectionData,
} from '#src/Structs/ControllerStructs';

const makeEvent = (id: string): EventData => ({
  eventID: id,
  uid: `uid-${id}`,
  title: `Event ${id}`,
  description: '',
  startTime: '2026-01-01T00:00:00Z',
  endTime: '2026-01-01T01:00:00Z',
  timeZone: 'EST',
  timeZoneID: 'America/New_York',
  location: 'Room',
  eventType: 'Shadow Event',
  lastUpdateTime: '2026-01-01T00:00:00Z',
  isFavorite: false,
  performers: [],
});

const makeList = (all: string[], existing: string[]): EventFeedbackSelectionData => ({
  events: all.map(makeEvent),
  existingFeedback: existing.map(makeEvent),
  performerAttached: [],
  matchingRoom: [],
});

const makeReport = (overrides: Partial<EventFeedbackReport> = {}): EventFeedbackReport => ({
  reportingUser: {userID: 'u1', username: 'sam'},
  eventTitle: 'Event',
  eventLocation: 'Room',
  eventTime: 'time',
  hostName: '',
  attendance: '',
  recapString: '',
  issuesString: '',
  ...overrides,
});

const submitted: EventFeedbackData = {
  eventUID: 'uid-1',
  eventTitle: 'Event',
  eventLocation: 'Room',
  eventTime: 'time',
  hostName: 'Host',
  attendance: '20',
  recapString: 'Went well',
  issuesString: 'None',
};

describe('withSubmittedFeedback', () => {
  it('takes the edited fields and marks the report as filed', () => {
    const result = withSubmittedFeedback(makeReport({id: 'r1'}), submitted, '2026-01-02T00:00:00Z');
    expect(result).toMatchObject({
      id: 'r1',
      hostName: 'Host',
      attendance: '20',
      recapString: 'Went well',
      issuesString: 'None',
      reportModDate: '2026-01-02T00:00:00Z',
    });
  });

  it('leaves an unloaded cache unloaded', () => {
    expect(withSubmittedFeedback(undefined, submitted, 'now')).toBeUndefined();
  });

  it('does not mutate its input', () => {
    const report = makeReport();
    withSubmittedFeedback(report, submitted, 'now');
    expect(report.hostName).toBe('');
    expect(report.reportModDate).toBeUndefined();
  });
});

describe('withFeedbackListed', () => {
  it('adds the event to existingFeedback in the order of events', () => {
    const result = withFeedbackListed(makeList(['3', '2', '1'], ['3', '1']), 'uid-2');
    expect(result?.existingFeedback.map(e => e.eventID)).toEqual(['3', '2', '1']);
  });

  it('adds the first feedback', () => {
    expect(withFeedbackListed(makeList(['2', '1'], []), 'uid-1')?.existingFeedback.map(e => e.eventID)).toEqual(['1']);
  });

  it('returns the same object when already listed or not eligible', () => {
    const list = makeList(['2', '1'], ['1']);
    expect(withFeedbackListed(list, 'uid-1')).toBe(list);
    expect(withFeedbackListed(list, 'uid-zzz')).toBe(list);
  });

  it('leaves an unloaded cache unloaded', () => {
    expect(withFeedbackListed(undefined, 'uid-1')).toBeUndefined();
  });
});
