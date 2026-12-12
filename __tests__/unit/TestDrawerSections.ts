import {buildDrawerSections, type DrawerSectionInputs} from '#src/Libraries/Drawer/DrawerSections';
import {appUrl} from '#src/Libraries/UrlParser';

const noRoles: DrawerSectionInputs = {
  hasVerified: false,
  hasTwitarrTeam: false,
  hasModerator: false,
  hasShutternaut: false,
  hasShutternautManager: false,
  hasAccountManager: false,
  hasHuntManager: false,
  hasPerformerSelfEditor: false,
  canAccessCommunitySupport: false,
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
  it('lists the sections in order', () => {
    expect(buildDrawerSections(noRoles).map(section => section.title)).toEqual([
      'Community',
      'Entertainment',
      'Documentation',
      'Special Roles',
      'Advanced',
    ]);
  });

  it('names the signed-in user on the profile row', () => {
    expect(find('Your Profile (sam)', {hasVerified: true, username: 'sam'})).toBeDefined();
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
  it('keeps Lighter and the Twitarr Web UI out of the More tab', () => {
    expect(find('Lighter')?.kind).toBe('link');
    expect(find('Lighter')?.route).toBeUndefined();
    expect(find('Twitarr Web UI')?.kind).toBe('site');
    expect(find('Twitarr Web UI')?.route).toBeUndefined();
  });

  it('gives every other row a root route for the More tab and a URL for compact', () => {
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
      expect(item.route?.name).toBeTruthy();
      expect(item.url).toBeTruthy();
    }
  });

  it('opens Settings through the nested settings stack', () => {
    expect(find('Settings')?.route).toEqual({name: 'MainSettingsScreen', params: {screen: 'SettingsScreen'}});
  });
});
