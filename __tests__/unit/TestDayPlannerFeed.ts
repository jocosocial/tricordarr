import {getDayPlannerFeedUrl, toWebcalUrl} from '#src/Libraries/DayPlannerFeed';

describe('getDayPlannerFeedUrl', () => {
  it('builds the feed path under the server URL', () => {
    expect(getDayPlannerFeedUrl('https://twitarr.com', 'sam')).toBe(
      'https://twitarr.com/dayplanner/sam/jocoDayPlanner.ics',
    );
  });

  it('tolerates a trailing slash on the server URL', () => {
    expect(getDayPlannerFeedUrl('https://twitarr.com/', 'sam')).toBe(
      'https://twitarr.com/dayplanner/sam/jocoDayPlanner.ics',
    );
  });

  it('percent-encodes the username', () => {
    expect(getDayPlannerFeedUrl('https://twitarr.com', 'a b/c')).toBe(
      'https://twitarr.com/dayplanner/a%20b%2Fc/jocoDayPlanner.ics',
    );
  });

  it('keeps a port', () => {
    expect(getDayPlannerFeedUrl('http://127.0.0.1:8081', 'sam')).toBe(
      'http://127.0.0.1:8081/dayplanner/sam/jocoDayPlanner.ics',
    );
  });
});

describe('toWebcalUrl', () => {
  it('replaces https and http with webcal', () => {
    expect(toWebcalUrl('https://twitarr.com/x.ics')).toBe('webcal://twitarr.com/x.ics');
    expect(toWebcalUrl('http://127.0.0.1:8081/x.ics')).toBe('webcal://127.0.0.1:8081/x.ics');
  });

  it('leaves other schemes alone', () => {
    expect(toWebcalUrl('webcal://twitarr.com/x.ics')).toBe('webcal://twitarr.com/x.ics');
  });
});
