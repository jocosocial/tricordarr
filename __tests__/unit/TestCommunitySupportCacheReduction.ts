import type {InfiniteData} from '@tanstack/react-query';

import {
  CommunitySupportActionType,
  CommunitySupportReportIntent,
  CommunitySupportReportStatus,
} from '#src/Enums/CommunitySupport';
import {CommunitySupportReportStatusHelpers} from '#src/Helpers/Enums/CommunitySupportHelpers';
import {
  applyCreatedActions,
  applyCreatedReport,
  applyDiscussionStarted,
  applyUpdatedReport,
  reportMatchesParams,
} from '#src/Libraries/CommunitySupport/CommunitySupportCacheReduction';
import type {
  CommunitySupportActionData,
  CommunitySupportActionListData,
  CommunitySupportReportData,
  CommunitySupportReportListPageData,
} from '#src/Structs/ControllerStructs';

const author = {userID: 'u1', username: 'author'};

const makeReport = (id: string, status = CommunitySupportReportStatus.new): CommunitySupportReportData => ({
  id,
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
  status,
  statusLabel: CommunitySupportReportStatusHelpers.getLabel(status),
  title: `Report ${id}`,
  author,
  memberName: 'Member',
  reporterName: '',
  reporterHandleText: '',
  reporterCabin: '',
  subjectName: '',
  reporterExperienced: false,
  reporterWitnessed: false,
  intent: CommunitySupportReportIntent.followUp,
  mayContact: false,
  experienceTime: 'Tuesday',
  experienceLocation: 'Pool',
  experienceDescription: 'Something happened',
  preferredOutcome: '',
  livedExperiences: '',
  actions: [],
});

const makeRow = (id: string, status = CommunitySupportReportStatus.new) => ({
  id,
  createdAt: '2026-01-01T00:00:00Z',
  status,
  statusLabel: CommunitySupportReportStatusHelpers.getLabel(status),
  intent: CommunitySupportReportIntent.followUp,
  experienceLocation: 'Pool',
  title: `Report ${id}`,
  author,
  hasDiscussion: false,
});

const makeData = (
  ids: string[],
  status = CommunitySupportReportStatus.new,
  total = ids.length,
): InfiniteData<CommunitySupportReportListPageData> => ({
  pageParams: [undefined],
  pages: [{items: ids.map(id => makeRow(id, status)), paginator: {total, start: 0, limit: 50}}],
});

const ids = (data: InfiniteData<CommunitySupportReportListPageData>) =>
  data.pages.flatMap(page => page.items.map(item => item.id));

describe('reportMatchesParams', () => {
  it('matches everything when there is no status filter', () => {
    expect(reportMatchesParams(undefined, CommunitySupportReportStatus.resolved)).toBe(true);
    expect(reportMatchesParams({status: []}, CommunitySupportReportStatus.resolved)).toBe(true);
  });

  it('matches only the filtered statuses', () => {
    const open = {status: CommunitySupportReportStatusHelpers.openStatuses()};
    expect(reportMatchesParams(open, CommunitySupportReportStatus.inProgress)).toBe(true);
    expect(reportMatchesParams(open, CommunitySupportReportStatus.resolved)).toBe(false);
  });
});

describe('applyCreatedReport', () => {
  it('prepends the report to a list whose filter includes its status and bumps the total', () => {
    const result = applyCreatedReport(
      makeData(['a']),
      {status: CommunitySupportReportStatusHelpers.openStatuses()},
      makeReport('x'),
    );
    expect(ids(result)).toEqual(['x', 'a']);
    expect(result.pages[0].paginator.total).toBe(2);
  });

  it('prepends to an unfiltered list', () => {
    expect(
      ids(applyCreatedReport(makeData(['a']), undefined, makeReport('x', CommunitySupportReportStatus.infoOnly))),
    ).toEqual(['x', 'a']);
  });

  it('ignores lists whose filter excludes its status', () => {
    const data = makeData(['a'], CommunitySupportReportStatus.resolved);
    expect(applyCreatedReport(data, {status: [CommunitySupportReportStatus.resolved]}, makeReport('x'))).toBe(data);
  });

  it('does not duplicate a report already present', () => {
    const data = makeData(['x']);
    expect(applyCreatedReport(data, undefined, makeReport('x'))).toBe(data);
  });
});

describe('applyUpdatedReport', () => {
  it('replaces the row in place when it still belongs', () => {
    const result = applyUpdatedReport(
      makeData(['a', 'b']),
      {status: CommunitySupportReportStatusHelpers.openStatuses()},
      makeReport('b', CommunitySupportReportStatus.inProgress),
    );
    expect(ids(result)).toEqual(['a', 'b']);
    expect(result.pages[0].items[1].status).toBe(CommunitySupportReportStatus.inProgress);
    expect(result.pages[0].paginator.total).toBe(2);
  });

  it('removes the row when its new status leaves the filter', () => {
    const result = applyUpdatedReport(
      makeData(['a', 'b']),
      {status: CommunitySupportReportStatusHelpers.openStatuses()},
      makeReport('a', CommunitySupportReportStatus.resolved),
    );
    expect(ids(result)).toEqual(['b']);
    expect(result.pages[0].paginator.total).toBe(1);
  });

  it('leaves a list alone when the report is absent and its filter excludes it', () => {
    const data = makeData(['a']);
    expect(
      applyUpdatedReport(
        data,
        {status: [CommunitySupportReportStatus.new]},
        makeReport('z', CommunitySupportReportStatus.resolved),
      ),
    ).toBe(data);
  });

  it('inserts an absent report whose new status enters the filter, in newest-first order', () => {
    const data = makeData(['a', 'b'], CommunitySupportReportStatus.resolved);
    data.pages[0].items[0].createdAt = '2026-01-03T00:00:00Z';
    data.pages[0].items[1].createdAt = '2025-12-01T00:00:00Z';
    const result = applyUpdatedReport(
      data,
      {status: [CommunitySupportReportStatus.resolved]},
      makeReport('x', CommunitySupportReportStatus.resolved),
    );
    expect(ids(result)).toEqual(['a', 'x', 'b']);
    expect(result.pages[0].paginator.total).toBe(3);
  });

  it('appends an absent report older than every row when the whole list is loaded', () => {
    const data = makeData(['a'], CommunitySupportReportStatus.resolved);
    data.pages[0].items[0].createdAt = '2026-02-01T00:00:00Z';
    const result = applyUpdatedReport(data, undefined, makeReport('x'));
    expect(ids(result)).toEqual(['a', 'x']);
  });

  it('skips an absent report older than every row when more rows remain on the server', () => {
    const data = makeData(['a'], CommunitySupportReportStatus.resolved, 5);
    data.pages[0].items[0].createdAt = '2026-02-01T00:00:00Z';
    expect(applyUpdatedReport(data, undefined, makeReport('x'))).toBe(data);
  });
});

describe('applyDiscussionStarted', () => {
  it('flags only the matching row', () => {
    const result = applyDiscussionStarted(makeData(['a', 'b']), 'b');
    expect(result.pages[0].items.map(item => item.hasDiscussion)).toEqual([false, true]);
  });

  it('leaves a list alone when the report is absent', () => {
    const data = makeData(['a']);
    expect(applyDiscussionStarted(data, 'z')).toBe(data);
  });
});

describe('applyCreatedActions', () => {
  const makeAction = (id: string, createdAt: string): CommunitySupportActionData => ({
    id,
    actionType: CommunitySupportActionType.statusChanged,
    actionLabel: 'Status changed',
    actor: author,
    note: '',
    createdAt,
  });
  const makeLog = (actions: CommunitySupportActionData[]): InfiniteData<CommunitySupportActionListData> => ({
    pageParams: [undefined],
    pages: [{items: actions, paginator: {total: actions.length, start: 0, limit: 50}}],
  });

  it('puts the newest entry on top and bumps the total', () => {
    const existing = makeAction('old', '2026-01-01T00:00:00Z');
    const result = applyCreatedActions(makeLog([existing]), [
      makeAction('n2', '2026-01-03T00:00:00Z'),
      makeAction('n1', '2026-01-02T00:00:00Z'),
    ]);
    expect(result.pages[0].items.map(a => a.id)).toEqual(['n2', 'n1', 'old']);
    expect(result.pages[0].paginator.total).toBe(3);
  });

  it('skips entries already in the log', () => {
    const existing = makeAction('old', '2026-01-01T00:00:00Z');
    const data = makeLog([existing]);
    expect(applyCreatedActions(data, [existing])).toBe(data);
  });
});
