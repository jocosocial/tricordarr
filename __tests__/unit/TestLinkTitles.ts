import {getLinkTitleTarget, linkTitleRules, truncateLinkTitle} from '#src/Libraries/Links/LinkTitles';

const UUID = '0b7a5a52-1c2e-4b9a-9d6e-3f1f0c2a7b11';

describe('getLinkTitleTarget', () => {
  it('points forum links at the thread detail endpoint', () => {
    expect(getLinkTitleTarget(`forum/${UUID}`)).toMatchObject({
      screen: 'ForumThreadScreen',
      endpoint: `/forum/${UUID}`,
    });
    expect(getLinkTitleTarget(`forum/${UUID}?initialReadCount=4`)?.endpoint).toBe(`/forum/${UUID}`);
  });

  it('points LFG and seamail links at the fez endpoint', () => {
    expect(getLinkTitleTarget(`lfg/${UUID}`)?.endpoint).toBe(`/fez/${UUID}`);
    expect(getLinkTitleTarget(`lfg/${UUID}/chat`)?.endpoint).toBe(`/fez/${UUID}`);
    expect(getLinkTitleTarget(`seamail/${UUID}`)?.endpoint).toBe(`/fez/${UUID}`);
  });

  it('points event, user and boardgame links at their detail endpoints', () => {
    expect(getLinkTitleTarget(`events/${UUID}`)?.endpoint).toBe(`/events/${UUID}`);
    expect(getLinkTitleTarget(`user/${UUID}`)?.endpoint).toBe(`/users/${UUID}`);
    expect(getLinkTitleTarget(`boardgames/${UUID}`)?.endpoint).toBe(`/boardgames/${UUID}`);
  });

  it('takes the title of a username link from the link itself', () => {
    expect(getLinkTitleTarget('username/heidi')?.inlineTitle).toBe('@heidi');
  });

  it('returns undefined for list paths and unknown paths', () => {
    expect(getLinkTitleTarget('lfg/joined')).toBeUndefined();
    expect(getLinkTitleTarget('forums')).toBeUndefined();
    expect(getLinkTitleTarget('no/such/path')).toBeUndefined();
  });
});

describe('linkTitleRules', () => {
  it('reads a forum or fez title from the first page of infinite data', () => {
    const data = {pages: [{title: 'Movie Night'}, {title: 'ignored'}], pageParams: [undefined]};
    expect(linkTitleRules.ForumThreadScreen?.title(data)).toBe('Movie Night');
    expect(linkTitleRules.LfgScreen?.title(data)).toBe('Movie Night');
  });

  it('reads titles from plain detail data', () => {
    expect(linkTitleRules.EventScreen?.title({title: 'Karaoke'})).toBe('Karaoke');
    expect(linkTitleRules.BoardgameScreen?.title({gameName: 'Catan'})).toBe('Catan');
    expect(linkTitleRules.PerformerScreen?.title({header: {name: 'Jonathan Coulton'}})).toBe('Jonathan Coulton');
    expect(linkTitleRules.UserProfileScreen?.title({username: 'sam'})).toBe('@sam');
  });

  it('ignores data that is not the expected shape', () => {
    for (const rule of Object.values(linkTitleRules)) {
      expect(rule?.title(undefined)).toBeUndefined();
      expect(rule?.title(null)).toBeUndefined();
      expect(rule?.title('nope')).toBeUndefined();
      expect(rule?.title({pages: []})).toBeUndefined();
      expect(rule?.title({title: 5})).toBeUndefined();
      expect(rule?.title({title: ''})).toBeUndefined();
    }
  });
});

describe('truncateLinkTitle', () => {
  it('leaves short titles alone and collapses whitespace', () => {
    expect(truncateLinkTitle('  Movie   Night ')).toBe('Movie Night');
  });

  it('cuts long titles to the limit with an ellipsis', () => {
    const result = truncateLinkTitle('x'.repeat(100), 10);
    expect(result).toHaveLength(10);
    expect(result.endsWith('…')).toBe(true);
  });
});
