import {AppIcons} from '#src/Enums/Icons';
import {PrivilegedUserAccounts, UserAccessLevel} from '#src/Enums/UserAccessLevel';

export type PrivilegedUsername = keyof typeof PrivilegedUserAccounts;

/** The value that stands for the user's own account wherever one of several accounts is picked. */
export const SELF_ACCOUNT = 'self';

export type PostAsValue = PrivilegedUsername | typeof SELF_ACCOUNT;

/** An account the user can view or post as. */
export interface AccountChoice {
  value: PostAsValue;
  label: string;
  icon: string;
  /** Unread items waiting for this account, where the screen knows. */
  unreadCount?: number;
}

const privilegedChoices: Record<PrivilegedUsername, AccountChoice> = {
  moderator: {value: PrivilegedUserAccounts.moderator, label: 'Moderator', icon: AppIcons.moderator},
  TwitarrTeam: {value: PrivilegedUserAccounts.TwitarrTeam, label: 'TwitarrTeam', icon: AppIcons.twitarrteam},
  THO: {value: PrivilegedUserAccounts.THO, label: 'THO', icon: AppIcons.tho},
  CommunitySupport: {
    value: PrivilegedUserAccounts.CommunitySupport,
    label: 'CommunitySupport',
    icon: AppIcons.communitySupport,
  },
  admin: {value: PrivilegedUserAccounts.admin, label: 'Admin', icon: AppIcons.admin},
};

/** The user's own account, then the privileged ones. Empty when there is nothing to choose between. */
export const buildAccountChoices = (username: string, privileged: PrivilegedUsername[]): AccountChoice[] =>
  privileged.length === 0
    ? []
    : [
        {value: SELF_ACCOUNT, label: username, icon: AppIcons.user},
        ...privileged.map(account => privilegedChoices[account]),
      ];

/**
 * The privileged accounts that may author an announcement. Unlike elsewhere, the server matches the exact access level:
 * THO may not post as TwitarrTeam, nor the other way around, and moderator is never an author. Someone who already is
 * admin isn't offered admin, since it would be the same as their own account.
 */
export const getAnnouncementAuthors = (accessLevel?: UserAccessLevel): PrivilegedUsername[] => {
  switch (accessLevel) {
    case UserAccessLevel.twitarrteam:
      return [PrivilegedUserAccounts.TwitarrTeam, PrivilegedUserAccounts.admin];
    case UserAccessLevel.tho:
      return [PrivilegedUserAccounts.THO, PrivilegedUserAccounts.admin];
    case UserAccessLevel.admin:
      return [PrivilegedUserAccounts.TwitarrTeam, PrivilegedUserAccounts.THO];
    default:
      return [];
  }
};

/** Whether an account other than the picked one has something unread, which a closed menu would otherwise hide. */
export const hasUnreadElsewhere = (choices: AccountChoice[], picked: PostAsValue): boolean =>
  choices.some(choice => choice.value !== picked && !!choice.unreadCount);
