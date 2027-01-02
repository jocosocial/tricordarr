import {UserAccessLevel} from '#src/Enums/UserAccessLevel';
import {buildAccountChoices, getAnnouncementAuthors, hasUnreadElsewhere} from '#src/Libraries/Account/PostAsAccounts';

/** Which accounts a user can post as, and when the closed picker has to point at another one. */

describe('getAnnouncementAuthors', () => {
  it('matches the exact access level, not everything below it', () => {
    expect(getAnnouncementAuthors(UserAccessLevel.twitarrteam)).toEqual(['TwitarrTeam', 'admin']);
    expect(getAnnouncementAuthors(UserAccessLevel.tho)).toEqual(['THO', 'admin']);
    expect(getAnnouncementAuthors(UserAccessLevel.admin)).toEqual(['TwitarrTeam', 'THO']);
  });

  it('offers nobody else an author', () => {
    expect(getAnnouncementAuthors(UserAccessLevel.moderator)).toEqual([]);
    expect(getAnnouncementAuthors(UserAccessLevel.verified)).toEqual([]);
    expect(getAnnouncementAuthors(undefined)).toEqual([]);
  });
});

describe('buildAccountChoices', () => {
  it('puts the own account first', () => {
    const choices = buildAccountChoices('sam', ['moderator', 'TwitarrTeam']);
    expect(choices.map(choice => choice.value)).toEqual(['self', 'moderator', 'TwitarrTeam']);
    expect(choices[0].label).toBe('sam');
  });

  it('is empty when the own account is the only one', () => {
    expect(buildAccountChoices('sam', [])).toEqual([]);
  });
});

describe('hasUnreadElsewhere', () => {
  const [self, moderator] = buildAccountChoices('sam', ['moderator']);
  const choices = [self, {...moderator, unreadCount: 2}];

  it('ignores the account being viewed', () => {
    expect(hasUnreadElsewhere(choices, 'self')).toBe(true);
    expect(hasUnreadElsewhere(choices, 'moderator')).toBe(false);
  });

  it('ignores accounts with nothing unread or no count', () => {
    expect(hasUnreadElsewhere([self, {...moderator, unreadCount: 0}], 'self')).toBe(false);
    expect(hasUnreadElsewhere([self, moderator], 'self')).toBe(false);
  });
});
