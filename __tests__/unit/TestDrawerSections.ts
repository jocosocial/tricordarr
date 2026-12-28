import {buildDrawerSections, type DrawerSectionInputs, type DrawerTabInput} from '#src/Libraries/Drawer/DrawerSections';
import {appUrl} from '#src/Libraries/UrlParser';

const tabs: DrawerTabInput[] = [
  {routeName: 'HomeTab', label: 'Today', icon: 'home', focused: true},
  {routeName: 'ForumsTab', label: 'Forums', icon: 'forum', badge: 3, focused: false},
  {routeName: 'SeamailTab', label: 'Seamail', icon: 'email', focused: false},
  {routeName: 'LfgTab', label: 'LFG', icon: 'calendar', focused: false},
  {routeName: 'ScheduleTab', label: 'Schedule', icon: 'calendar-star', focused: false},
];

const noRoles: DrawerSectionInputs = {
  navChrome: 'bottomBar',
  tabs,
  hasVerified: false,
  hasTwitarrTeam: false,
  hasModerator: false,
  hasShutternaut: false,
  hasShutternautManager: false,
  hasAccountManager: false,
  hasHuntManager: false,
  hasPerformerSelfEditor: false,
  canAccessCommunitySupport: false,
  enableDiningMenus: false,
  communitySupportBadge: 0,
  moderatorBadge: 0,
  serverAdminBadge: 0,
};

const items = (inputs: Partial<DrawerSectionInputs> = {}) =>
  buildDrawerSections({...noRoles, ...inputs}).flatMap(section => section.items);
const labels = (inputs: Partial<DrawerSectionInputs> = {}) => items(inputs).map(item => item.label);
const find = (label: string, inputs: Partial<DrawerSectionInputs> = {}) =>
  items(inputs).find(item => item.label === label);

describe('drawer sections', () => {
  it('shows Dining Menus under Documentation only with experiments on', () => {
    expect(find('Dining Menus')).toBeUndefined();
    expect(find('Dining Menus', {enableDiningMenus: true})?.url).toBe(appUrl('dining'));
  });

  it('lists the sections in order, with no Main section on compact', () => {
    expect(buildDrawerSections(noRoles).map(section => section.title)).toEqual([
      'Community',
      'Entertainment',
      'Documentation',
      'Special Roles',
      'Advanced',
    ]);
  });

  it('puts Main first on the rail chrome', () => {
    const navChrome = 'rail';
    expect(buildDrawerSections({...noRoles, navChrome}).map(section => section.title)).toEqual([
      'Main',
      'Community',
      'Entertainment',
      'Documentation',
      'Special Roles',
      'Advanced',
    ]);
  });

  const rows = (title: string) =>
    buildDrawerSections({...noRoles, hasVerified: true})
      .find(section => section.title === title)
      ?.items.map(item => item.label);

  it('lists Community with Photo Stream first and no profile row', () => {
    expect(rows('Community')).toEqual(['Photo Stream', 'Directory', 'Favorite Users', 'Performers', 'Quartermastarr']);
  });

  it('lists Entertainment from Puzzle Hunts to Micro Karaoke', () => {
    expect(rows('Entertainment')).toEqual([
      'Puzzle Hunts',
      'Board Games',
      'Karaoke',
      'Lighter',
      'Daily Themes',
      'Micro Karaoke',
    ]);
  });

  it('keeps verified-only rows from unverified users', () => {
    expect(labels()).not.toContain('Directory');
    expect(labels({hasVerified: true})).toContain('Directory');
  });
});

describe('drawer Shutternauts hub', () => {
  it('deep links to the Shutternaut hub for Shutternauts', () => {
    expect(find('Shutternauts', {hasShutternaut: true})?.url).toBe(appUrl('shutternauts'));
  });

  it.each([
    ['Shutternaut Managers', {hasShutternautManager: true}],
    ['TwitarrTeam', {hasTwitarrTeam: true}],
  ])('offers the hub to %s', (_label, grant) => {
    expect(labels(grant)).toContain('Shutternauts');
  });

  it('is not offered to users without a Shutternaut role or TwitarrTeam', () => {
    expect(labels()).not.toContain('Shutternauts');
  });

  it('replaces the individual Shutternaut drawer items', () => {
    const all = labels({hasShutternautManager: true, hasTwitarrTeam: true});
    expect(all).not.toContain('Shutternaut Calendar');
    expect(all).not.toContain('Manage Shutternauts');
    expect(all).not.toContain('Photographer Report');
  });
});

describe('drawer Server Admin access', () => {
  it('does not offer Server Admin to users without TwitarrTeam', () => {
    expect(labels()).not.toContain('Server Admin');
  });

  it('offers Server Admin to TwitarrTeam', () => {
    expect(labels({hasTwitarrTeam: true})).toContain('Server Admin');
  });

  it('no longer offers Server Admin to Account Managers, whose tools moved to Special Roles', () => {
    expect(labels({hasAccountManager: true})).not.toContain('Server Admin');
  });

  it('does not offer Server Admin to Hunt Managers, whose hunt tools are no longer in it', () => {
    expect(labels({hasHuntManager: true})).not.toContain('Server Admin');
  });
});

describe('drawer registration code access', () => {
  it('does not offer Registration Codes without the role or TwitarrTeam', () => {
    expect(labels()).not.toContain('Registration Codes');
  });

  it.each([{hasAccountManager: true}, {hasTwitarrTeam: true}])('offers Registration Codes to %o', grant => {
    expect(labels(grant)).toContain('Registration Codes');
  });
});

describe('drawer puzzle hunt management access', () => {
  it('does not offer Manage Puzzle Hunts without the manager role or TwitarrTeam', () => {
    expect(labels()).not.toContain('Manage Puzzle Hunts');
  });

  it.each([{hasHuntManager: true}, {hasTwitarrTeam: true}])('offers Manage Puzzle Hunts to %o', grant => {
    expect(labels(grant)).toContain('Manage Puzzle Hunts');
  });
});

describe('drawer privileged badges', () => {
  it('carries the counts on the Community Support, Moderator Actions and Server Admin rows', () => {
    const inputs = {
      canAccessCommunitySupport: true,
      hasModerator: true,
      hasTwitarrTeam: true,
      communitySupportBadge: 2,
      moderatorBadge: 3,
      serverAdminBadge: 4,
    };
    expect(find('Community Support', inputs)?.badge).toBe(2);
    expect(find('Moderator Actions', inputs)?.badge).toBe(3);
    expect(find('Server Admin', inputs)?.badge).toBe(4);
  });
});

describe('drawer row kinds', () => {
  it('marks Lighter as a link and the Twitarr Web UI as a site', () => {
    expect(find('Lighter')?.kind).toBe('link');
    expect(find('Twitarr Web UI')?.kind).toBe('site');
    expect(find('Twitarr Web UI')?.url).toBeUndefined();
  });

  it('gives every destination a URL to open', () => {
    const everyRole = {
      hasVerified: true,
      hasTwitarrTeam: true,
      hasModerator: true,
      hasPerformerSelfEditor: true,
      canAccessCommunitySupport: true,
    };
    const destinations = items(everyRole).filter(item => item.kind === 'destination');
    expect(destinations.length).toBeGreaterThan(20);
    for (const item of destinations) {
      expect(item.url).toBeTruthy();
    }
  });
});

describe('drawer Main section', () => {
  const main = (navChrome: DrawerSectionInputs['navChrome'], over: Partial<DrawerSectionInputs> = {}) =>
    buildDrawerSections({...noRoles, navChrome, ...over}).find(section => section.title === 'Main');

  it('is absent on compact, which has the bottom bar', () => {
    expect(main('bottomBar')).toBeUndefined();
  });

  it('lists the five tabs in order on the rail', () => {
    expect(main('rail')?.items.map(item => item.label)).toEqual(['Today', 'Forums', 'Seamail', 'LFG', 'Schedule']);
  });

  it('makes tab rows that carry their route, badge and active state', () => {
    const rows = main('rail')?.items ?? [];
    expect(rows.every(row => row.kind === 'tab')).toBe(true);
    expect(rows.map(row => row.tabRoute)).toEqual(['HomeTab', 'ForumsTab', 'SeamailTab', 'LfgTab', 'ScheduleTab']);
    expect(rows.find(row => row.label === 'Forums')?.badge).toBe(3);
    expect(rows.filter(row => row.active).map(row => row.label)).toEqual(['Today']);
  });

  it('passes a tab badge style through to its row and leaves the other rows without one', () => {
    const badgeStyle = {backgroundColor: 'yellow', color: 'black'};
    const styled = tabs.map(tab => (tab.routeName === 'ScheduleTab' ? {...tab, badge: 2, badgeStyle} : tab));
    const rows = main('rail', {tabs: styled})?.items ?? [];
    const schedule = rows.find(row => row.label === 'Schedule');
    expect(schedule?.badge).toBe(2);
    expect(schedule?.badgeStyle).toBe(badgeStyle);
    expect(rows.find(row => row.label === 'Forums')?.badgeStyle).toBeUndefined();
  });

  it('is left out until the tab navigator has published its tabs', () => {
    expect(main('rail', {tabs: []})).toBeUndefined();
  });

  it('does not change the rows below it', () => {
    const rows = (navChrome: DrawerSectionInputs['navChrome']) =>
      buildDrawerSections({...noRoles, navChrome})
        .filter(section => section.title !== 'Main')
        .flatMap(section => section.items.map(item => item.key));
    expect(rows('rail')).toEqual(rows('bottomBar'));
  });
});
