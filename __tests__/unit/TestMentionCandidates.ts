import {
  filterMentionCandidates,
  getChatMentionCandidates,
  getMentionPlainText,
  MENTION_SUGGESTION_LIMIT,
} from '#src/Libraries/Users/MentionCandidates';
import type {UserHeader} from '#src/Structs/ControllerStructs';

const user = (username: string, displayName?: string): UserHeader => ({userID: username, username, displayName});
const names = (users: UserHeader[]) => users.map(u => u.username);

describe('getChatMentionCandidates', () => {
  const users = [user('me'), user('heidi'), user('moderator'), user('BlockedUser'), user('heidi')];

  it('leaves out yourself, blocked placeholders and repeats', () => {
    expect(names(getChatMentionCandidates(users, {currentUserID: 'me'}))).toEqual(['heidi', 'moderator']);
  });

  it('leaves out the account being acted as rather than your own', () => {
    expect(names(getChatMentionCandidates(users, {currentUserID: 'me', asPrivilegedUser: 'moderator'}))).toEqual([
      'me',
      'heidi',
    ]);
  });
});

describe('filterMentionCandidates', () => {
  const users = [user('zed'), user('sam.wise-the+2nd_x'), user('al', 'Samantha'), user('bosam'), user('samir')];

  it('offers everyone as soon as @ is typed', () => {
    expect(filterMentionCandidates(users, '')).toHaveLength(users.length);
  });

  it('matches usernames and display names, favorites then username prefixes first', () => {
    expect(names(filterMentionCandidates(users, 'SAM', [user('bosam')]))).toEqual([
      'bosam',
      'sam.wise-the+2nd_x',
      'samir',
      'al',
    ]);
  });

  it('matches punctuation in a username literally', () => {
    expect(names(filterMentionCandidates(users, 'sam.wise-the+'))).toEqual(['sam.wise-the+2nd_x']);
  });

  it('offers nothing for @ followed by a space', () => {
    expect(filterMentionCandidates([user('a', 'Big Al')], ' ')).toEqual([]);
  });

  it('caps a large chat', () => {
    const many = Array.from({length: MENTION_SUGGESTION_LIMIT + 10}, (_, i) => user(`user${i}`));
    expect(filterMentionCandidates(many, '')).toHaveLength(MENTION_SUGGESTION_LIMIT);
  });
});

describe('getMentionPlainText', () => {
  it('posts mention markup as the username with its punctuation', () => {
    expect(getMentionPlainText('hi {@}[sam.wise-the+2nd_x](abc-123), ok')).toBe('hi @sam.wise-the+2nd_x, ok');
  });
});
