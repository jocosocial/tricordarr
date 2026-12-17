import {FezType} from '#src/Enums/FezType';
import {buildDraftsList, getOutboxStatusText} from '#src/Libraries/Outbox/DraftsList';
import {getOutboxKind} from '#src/Libraries/Outbox/OutboxKinds';
import {getPendingScheduleItems, mergePendingScheduleItems} from '#src/Libraries/Outbox/OutboxSchedule';
import type {OutboxItem} from '#src/Libraries/Outbox/OutboxSchema';
import type {ComposerDraft} from '#src/Libraries/Storage/ComposerDraftStorage';
import type {FezData} from '#src/Structs/ControllerStructs';
import type {CruiseDayTime} from '#src/Types';

const makeItem = (overrides: Partial<OutboxItem> & {startTime?: string; title?: string} = {}): OutboxItem => {
  const {startTime = '2027-03-08T15:00:00.000Z', title = 'Trivia', ...rest} = overrides;
  return {
    id: 'item-1',
    kind: 'fezCreate',
    state: 'queued',
    idempotencyKey: 'key-1',
    attempts: 0,
    transientFailures: 0,
    serverErrors: 0,
    outcomeUnknown: false,
    createdAt: '2027-03-01T10:00:00.000Z',
    updatedAt: '2027-03-01T10:00:00.000Z',
    body: {
      fezType: FezType.personalEvent,
      title,
      info: 'Bring a pencil',
      startTime,
      endTime: Number.isNaN(Date.parse(startTime))
        ? startTime
        : new Date(Date.parse(startTime) + 30 * 60_000).toISOString(),
      location: 'Lido',
      minCapacity: 0,
      maxCapacity: 0,
      initialUsers: [],
    },
    users: [],
    ...rest,
  } as OutboxItem;
};

// One cruise day per UTC day, with day 1 on 2027-03-07.
const calcDayTime = (date: Date): CruiseDayTime =>
  ({cruiseDay: date.getUTCDate() - 6, dayMinutes: date.getUTCHours() * 60 + date.getUTCMinutes()}) as CruiseDayTime;
const tzAtTime = () => 'America/New_York';
const options = {calcDayTime, tzAtTime};

describe('getPendingScheduleItems', () => {
  it('projects queued, sending and reviewed items but not drafts', () => {
    const items = [
      makeItem({id: 'queued', state: 'queued'}),
      makeItem({id: 'sending', state: 'sending'}),
      makeItem({id: 'review', state: 'needsReview'}),
      makeItem({id: 'draft', state: 'draft'}),
    ];
    expect(getPendingScheduleItems(items, options).map(item => item.outboxID)).toEqual(['queued', 'sending', 'review']);
  });

  it('keeps only the asked-for cruise day, and every day when none is asked for', () => {
    const items = [
      makeItem({id: 'day2', startTime: '2027-03-08T15:00:00.000Z'}),
      makeItem({id: 'day3', startTime: '2027-03-09T15:00:00.000Z'}),
    ];
    expect(getPendingScheduleItems(items, {...options, cruiseDay: 2}).map(item => item.outboxID)).toEqual(['day2']);
    expect(getPendingScheduleItems(items, {...options, cruiseDay: 5})).toEqual([]);
    expect(getPendingScheduleItems(items, options)).toHaveLength(2);
  });

  it('carries the fields a schedule list needs and sorts by start', () => {
    const items = [
      makeItem({id: 'late', startTime: '2027-03-08T20:00:00.000Z', title: 'Late'}),
      makeItem({id: 'early', startTime: '2027-03-08T09:00:00.000Z', title: 'Early'}),
    ];
    const pending = getPendingScheduleItems(items, options);
    expect(pending.map(item => item.title)).toEqual(['Early', 'Late']);
    expect(pending[0]).toMatchObject({
      outboxID: 'early',
      state: 'queued',
      startTime: '2027-03-08T09:00:00.000Z',
      endTime: '2027-03-08T09:30:00.000Z',
      timeZoneID: 'America/New_York',
      location: 'Lido',
    });
    expect(pending[0].statusText).toContain('Not sent');
  });

  it('skips an item with an unreadable start time', () => {
    expect(getPendingScheduleItems([makeItem({startTime: 'not a date'})], options)).toEqual([]);
  });
});

describe('mergePendingScheduleItems', () => {
  const fez = (fezID: string, startTime: string) => ({fezID, startTime}) as FezData;

  it('returns the same list when nothing is pending', () => {
    const list = [fez('a', '2027-03-08T10:00:00.000Z')];
    expect(mergePendingScheduleItems(list, [])).toBe(list);
  });

  it('places pending items by start time, ahead of a real item on a tie', () => {
    const list = [fez('a', '2027-03-08T10:00:00.000Z'), fez('b', '2027-03-08T15:00:00.000Z')];
    const pending = getPendingScheduleItems(
      [
        makeItem({id: 'tie', startTime: '2027-03-08T15:00:00.000Z'}),
        makeItem({id: 'noon', startTime: '2027-03-08T12:00:00.000Z'}),
      ],
      options,
    );
    const ids = mergePendingScheduleItems(list, pending).map(item => ('outboxID' in item ? item.outboxID : item.fezID));
    expect(ids).toEqual(['a', 'noon', 'tie', 'b']);
  });
});

describe('buildDraftsList', () => {
  const composerDraft = (forumID: string, updatedAt: string): ComposerDraft => ({
    target: {kind: 'forum', forumID, title: forumID},
    text: 'hello',
    images: [],
    createdAt: updatedAt,
    updatedAt,
  });

  it('separates what is waiting from what is a draft', () => {
    const {waiting, drafts} = buildDraftsList(
      [composerDraft('thread', '2027-03-02T10:00:00.000Z')],
      [
        makeItem({id: 'queued-new', createdAt: '2027-03-03T10:00:00.000Z'}),
        makeItem({id: 'review-old', state: 'needsReview', createdAt: '2027-03-01T10:00:00.000Z'}),
        makeItem({id: 'draft', state: 'draft', updatedAt: '2027-03-04T10:00:00.000Z'}),
      ],
    );
    expect(waiting.map(item => item.id)).toEqual(['review-old', 'queued-new']);
    expect(drafts.map(entry => (entry.source === 'outbox' ? entry.item.id : entry.draft.target.title))).toEqual([
      'draft',
      'thread',
    ]);
  });
});

describe('getOutboxStatusText', () => {
  it('never reads as sent', () => {
    const states: OutboxItem['state'][] = ['queued', 'sending', 'draft', 'needsReview'];
    for (const state of states) {
      for (const outcomeUnknown of [true, false]) {
        const text = getOutboxStatusText(makeItem({state, outcomeUnknown}));
        expect(text).not.toMatch(/^Sent|was sent|has been sent/i);
      }
    }
  });

  it('says a queued item waits for Send Now when pending content is switched off', () => {
    const text = getOutboxStatusText(makeItem({state: 'queued'}), false);
    expect(text).toContain('Send Now');
    expect(text).not.toContain('when Twitarr can be reached');
    expect(getPendingScheduleItems([makeItem()], {...options, automatic: false})[0].statusText).toBe(text);
  });

  it("gives the server's reason for an item that needs review", () => {
    const item = makeItem({
      state: 'needsReview',
      lastError: {kind: 'rejected', status: 400, reason: 'title is too long', at: '2027-03-01T10:00:00.000Z'},
    });
    expect(getOutboxStatusText(item)).toContain('title is too long');
  });
});

describe('OutboxKinds fezCreate', () => {
  const withBody = (body: Partial<OutboxItem['body']>): OutboxItem => {
    const item = makeItem();
    return {...item, body: {...item.body, ...body}};
  };

  it('labels and routes each kind of chat', () => {
    const event = withBody({fezType: FezType.privateEvent});
    const lfg = withBody({fezType: FezType.activity});
    const seamail = withBody({fezType: FezType.open});
    expect(getOutboxKind(event).getLabel(event)).toBe('Private Event');
    expect(getOutboxKind(lfg).getLabel(lfg)).toBe('LFG');
    expect(getOutboxKind(seamail).getLabel(seamail)).toBe('Seamail');
    expect(getOutboxKind(event).getEditPath(event)).toContain('privateevent/create');
    expect(getOutboxKind(lfg).getEditPath(lfg)).toContain('lfg/create');
    expect(getOutboxKind(seamail).getEditPath(seamail)).toContain('seamail/create');
    for (const item of [event, lfg, seamail]) {
      expect(getOutboxKind(item).getEditPath(item)).toContain(`outboxID=${item.id}`);
    }
  });

  it('places only private events on the schedule', () => {
    const lfg = withBody({fezType: FezType.activity});
    const seamail = withBody({fezType: FezType.open, startTime: undefined, endTime: undefined});
    expect(getPendingScheduleItems([makeItem(), lfg, seamail], options)).toHaveLength(1);
  });

  it("summarises a Seamail by its opening message and titles one without a subject by who it's to", () => {
    const seamail = withBody({fezType: FezType.open, title: '', firstPost: {text: 'hello there', images: []}});
    expect(getOutboxKind(seamail).getSummary(seamail)).toBe('hello there');
    expect(getOutboxKind(seamail).getTitle(seamail)).toBe('Untitled');
  });
});
