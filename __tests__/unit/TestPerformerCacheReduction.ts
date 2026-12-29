import type {InfiniteData} from '@tanstack/react-query';

import {removePerformerFromPages, upsertPerformerInPages} from '#src/Libraries/Performer/PerformerCacheReduction';
import type {PerformerHeaderData, PerformerResponseData} from '#src/Structs/ControllerStructs';

const makeHeader = (name: string, id = name): PerformerHeaderData => ({id, name, isOfficialPerformer: true});

const makeData = (pages: string[][], total = pages.flat().length): InfiniteData<PerformerResponseData> => {
  let start = 0;
  return {
    pageParams: pages.map(() => undefined),
    pages: pages.map(names => {
      const page = {performers: names.map(name => makeHeader(name)), paginator: {total, start, limit: 2}};
      start += names.length;
      return page;
    }),
  };
};

const names = (data: InfiniteData<PerformerResponseData>) => data.pages.map(p => p.performers.map(h => h.name));
const totals = (data: InfiniteData<PerformerResponseData>) => data.pages.map(p => p.paginator.total);

describe('upsertPerformerInPages', () => {
  it('sorts a new performer by the last word of the name, ignoring case', () => {
    const result = upsertPerformerInPages(makeData([['Zoe Adams', 'Amy Young']]), makeHeader('Zed miller'));
    expect(names(result)).toEqual([['Zoe Adams', 'Zed miller', 'Amy Young']]);
    expect(totals(result)).toEqual([3]);
  });

  it('leaves an edited performer where it is when the sort key is the same', () => {
    const data = makeData([['Paul Storm', 'Amy Storm'], ['Al Young']]);
    const result = upsertPerformerInPages(data, {...makeHeader('Amy B Storm', 'Amy Storm'), photo: 'new.jpg'});
    expect(names(result)).toEqual([['Paul Storm', 'Amy B Storm'], ['Al Young']]);
    expect(result.pages[0].performers[1].photo).toBe('new.jpg');
    expect(totals(result)).toEqual([3, 3]);
  });

  it('moves a renamed performer without changing the total', () => {
    const result = upsertPerformerInPages(
      makeData([['Zoe Adams', 'Bo Lee'], ['Amy Young']]),
      makeHeader('Zoe Zane', 'Zoe Adams'),
    );
    expect(names(result).flat()).toEqual(['Bo Lee', 'Amy Young', 'Zoe Zane']);
    expect(totals(result)).toEqual([3, 3]);
  });

  it('counts but does not show a performer that belongs on a page not loaded yet', () => {
    const result = upsertPerformerInPages(makeData([['Zoe Adams', 'Bo Lee']], 5), makeHeader('Amy Young'));
    expect(names(result)).toEqual([['Zoe Adams', 'Bo Lee']]);
    expect(totals(result)).toEqual([6]);
  });

  it('gives the same list when run twice', () => {
    const once = upsertPerformerInPages(makeData([['Zoe Adams']]), makeHeader('Bo Lee'));
    expect(upsertPerformerInPages(once, makeHeader('Bo Lee'))).toEqual(once);
  });
});

describe('removePerformerFromPages', () => {
  it('lowers the total only by the rows removed', () => {
    const data = makeData([['Zoe Adams', 'Bo Lee']]);
    expect(totals(removePerformerFromPages(data, 'Bo Lee'))).toEqual([1]);
    expect(totals(removePerformerFromPages(data, 'nobody'))).toEqual([2]);
  });
});
