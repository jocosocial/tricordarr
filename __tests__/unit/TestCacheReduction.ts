import {type InfiniteData, QueryClient} from '@tanstack/react-query';

import {
  adjustPaginatorTotal,
  cancelQueriesWithData,
  flattenPagesUnique,
  insertSortedWithinLoaded,
  type PageItemAccessor,
} from '#src/Libraries/CacheReduction';

interface TestPage {
  items: {id: string}[];
  paginator: {total: number; start: number; limit: number};
}

const makeData = (pages: string[][], total = 10): InfiniteData<TestPage> => ({
  pageParams: pages.map((_, i) => i),
  pages: pages.map((ids, i) => ({items: ids.map(id => ({id})), paginator: {total, start: i * 2, limit: 2}})),
});

describe('adjustPaginatorTotal', () => {
  it('adds the delta to every page and leaves items alone', () => {
    const data = makeData([['a', 'b'], ['c']]);
    const result = adjustPaginatorTotal(data, 1);
    expect(result.pages.map(p => p.paginator.total)).toEqual([11, 11]);
    expect(result.pages[0].items).toBe(data.pages[0].items);
    expect(data.pages[0].paginator.total).toBe(10);
  });

  it('clamps at zero', () => {
    expect(adjustPaginatorTotal(makeData([['a']], 1), -5).pages[0].paginator.total).toBe(0);
  });

  it('returns the same reference for a zero delta', () => {
    const data = makeData([['a']]);
    expect(adjustPaginatorTotal(data, 0)).toBe(data);
  });
});

describe('flattenPagesUnique', () => {
  it('keeps the first occurrence of a duplicated key across pages', () => {
    const data = makeData([
      ['a', 'b'],
      ['b', 'c'],
    ]);
    expect(
      flattenPagesUnique(
        data,
        p => p.items,
        i => i.id,
      ).map(i => i.id),
    ).toEqual(['a', 'b', 'c']);
  });

  it('skips pages with no items', () => {
    const data = makeData([['a']]);
    expect(
      flattenPagesUnique<TestPage, {id: string}, string>(
        data,
        () => undefined,
        i => i.id,
      ),
    ).toEqual([]);
  });
});

describe('cancelQueriesWithData', () => {
  const KEY = ['/test'];
  const clients: QueryClient[] = [];

  /** A QueryClient that is cleared after the test so its gc timers don't keep the worker alive. */
  const makeClient = () => {
    const client = new QueryClient();
    clients.push(client);
    return client;
  };

  afterEach(() => {
    clients.splice(0).forEach(client => client.clear());
  });

  /** A fetch that resolves once `release` is called, so a test can hold it in flight. */
  const gate = () => {
    let release: () => void = () => {};
    const promise = new Promise<void>(resolve => {
      release = resolve;
    });
    return {promise, release};
  };

  it('does not cancel a first load, so it still fills the cache', async () => {
    const client = makeClient();
    const {promise, release} = gate();
    const fetching = client.fetchQuery({
      queryKey: [...KEY, 'first'],
      queryFn: async () => {
        await promise;
        return 'loaded';
      },
    });
    cancelQueriesWithData(client, KEY);
    release();
    await expect(fetching).resolves.toBe('loaded');
    expect(client.getQueryData([...KEY, 'first'])).toBe('loaded');
  });

  it('cancels a refetch of a query that already has data, keeping the old data', async () => {
    const client = makeClient();
    const queryKey = [...KEY, 'refetch'];
    client.setQueryData(queryKey, 'old');
    const {promise, release} = gate();
    const refetching = client.fetchQuery({
      queryKey,
      staleTime: 0,
      queryFn: async () => {
        await promise;
        return 'new';
      },
    });
    cancelQueriesWithData(client, KEY);
    release();
    await refetching.catch(() => undefined);
    expect(client.getQueryData(queryKey)).toBe('old');
    expect(client.getQueryState(queryKey)?.fetchStatus).toBe('idle');
  });
});

describe('insertSortedWithinLoaded', () => {
  const accessor: PageItemAccessor<TestPage, {id: string}> = {
    get: page => page.items,
    set: (page, items) => ({...page, items}),
  };
  const byID = (a: {id: string}, b: {id: string}) => a.id.localeCompare(b.id);
  const ids = (data: InfiniteData<TestPage>) => data.pages.flatMap(p => p.items.map(i => i.id));

  it('inserts before the first later item and raises the total', () => {
    const result = insertSortedWithinLoaded(makeData([['a', 'c']], 4), accessor, {id: 'b'}, byID);
    expect(ids(result)).toEqual(['a', 'b', 'c']);
    expect(result.pages[0].paginator.total).toBe(5);
  });

  it('appends when everything is loaded and the item sorts last', () => {
    const result = insertSortedWithinLoaded(makeData([['a', 'b']], 2), accessor, {id: 'z'}, byID);
    expect(ids(result)).toEqual(['a', 'b', 'z']);
    expect(result.pages[0].paginator.total).toBe(3);
  });

  it('skips the insert when it sorts after the loaded rows and more pages remain', () => {
    const result = insertSortedWithinLoaded(makeData([['a', 'b']], 10), accessor, {id: 'z'}, byID);
    expect(ids(result)).toEqual(['a', 'b']);
    expect(result.pages[0].paginator.total).toBe(11);
  });

  it('does not mutate its input', () => {
    const data = makeData([['a', 'c']], 2);
    insertSortedWithinLoaded(data, accessor, {id: 'b'}, byID);
    expect(ids(data)).toEqual(['a', 'c']);
    expect(data.pages[0].paginator.total).toBe(2);
  });
});
