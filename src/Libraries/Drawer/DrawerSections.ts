import {AppIcons} from '#src/Enums/Icons';
import {appUrl} from '#src/Libraries/UrlParser';

/**
 * The drawer's rows as data, so the modal drawer (compact) and the expanded rail (medium, expanded) render the same
 * sections with the same role gating. Every row opens through its URL. Layout.md section 7.4.
 */

export type DrawerItemKind =
  /** A screen reached through its deep link, which pushes onto Today's stack. */
  | 'destination'
  /** A root-stack screen that covers the shell (Lighter's fullscreen video). Opens through its URL. */
  | 'link'
  /** The Twitarr Web UI. Opens through a fresh timestamped site URL; */
  | 'site';

export interface DrawerItem {
  /** Stable identity. */
  key: string;
  label: string;
  icon: string;
  kind: DrawerItemKind;
  /** The deep link that opens it on compact (and for `link`). Absent for `site`, whose URL is built at press time. */
  url?: string;
  /** Count shown on the row. Omitted or zero shows nothing. */
  badge?: number;
}

export interface DrawerSection {
  title: string;
  items: DrawerItem[];
}

export interface DrawerSectionInputs {
  hasVerified: boolean;
  hasTwitarrTeam: boolean;
  hasModerator: boolean;
  hasShutternaut: boolean;
  hasShutternautManager: boolean;
  hasAccountManager: boolean;
  hasHuntManager: boolean;
  hasPerformerSelfEditor: boolean;
  canAccessCommunitySupport: boolean;
  /** The signed-in user's username, shown on the profile row. */
  username?: string;
  communitySupportBadge: number;
  moderatorBadge: number;
  serverAdminBadge: number;
}

const destination = (
  key: string,
  label: string,
  icon: string,
  urlParts: string[],
  extra?: Pick<DrawerItem, 'badge'>,
): DrawerItem => ({
  key,
  label,
  icon,
  kind: 'destination',
  url: appUrl(...urlParts),
  badge: extra?.badge,
});

/**
 * The drawer's sections and rows for a user, in display order. Rows the user's roles do not allow are left out.
 * Does not include the version footer, which the renderers add.
 */
export const buildDrawerSections = (inputs: DrawerSectionInputs): DrawerSection[] => {
  const {
    hasVerified,
    hasTwitarrTeam,
    hasModerator,
    hasShutternaut,
    hasShutternautManager,
    hasAccountManager,
    hasHuntManager,
    hasPerformerSelfEditor,
    canAccessCommunitySupport,
  } = inputs;
  const gated = (show: boolean, item: DrawerItem): DrawerItem[] => (show ? [item] : []);

  return [
    {
      title: 'Community',
      items: [
        ...gated(
          hasVerified,
          destination('profile', `Your Profile (${inputs.username ?? ''})`, AppIcons.profile, ['profile']),
        ),
        ...gated(hasVerified, destination('directory', 'Directory', AppIcons.group, ['users'])),
        ...gated(hasVerified, destination('favorites', 'Favorite Users', AppIcons.userFavorite, ['favorites'])),
        destination('performers', 'Performers', AppIcons.performer, ['performers']),
        destination('quartermaster', 'Quartermastarr', AppIcons.quartermaster, ['quartermaster']),
      ],
    },
    {
      title: 'Entertainment',
      items: [
        ...gated(hasVerified, destination('photostream', 'Photo Stream', AppIcons.photostream, ['photostream'])),
        ...gated(hasVerified, destination('microkaraoke', 'Micro Karaoke', AppIcons.microKaraoke, ['microkaraoke'])),
        destination('boardgames', 'Board Games', AppIcons.games, ['boardgames']),
        destination('karaoke', 'Karaoke', AppIcons.karaoke, ['karaoke']),
        {
          key: 'lighter',
          label: 'Lighter',
          icon: AppIcons.lighter,
          kind: 'link',
          url: appUrl('lighter'),
        },
        destination('dailyThemes', 'Daily Themes', AppIcons.dailyTheme, ['dailyThemes']),
        destination('hunts', 'Puzzle Hunts', AppIcons.hunts, ['hunts']),
      ],
    },
    {
      title: 'Documentation',
      items: [
        destination('map', 'Deck Map', AppIcons.map, ['map']),
        destination('time', 'Time Zones', AppIcons.time, ['time']),
        destination('faq', 'JoCo Cruise FAQ', AppIcons.faq, ['faq']),
        destination('codeOfConduct', 'Code of Conduct', AppIcons.codeofconduct, ['codeOfConduct']),
        destination('help', 'Help Manual', AppIcons.help, ['help']),
      ],
    },
    {
      title: 'Special Roles',
      items: [
        destination('eventFeedback', 'Shadow Event Host Form', AppIcons.feedback, ['eventfeedback']),
        ...gated(
          hasPerformerSelfEditor || hasTwitarrTeam,
          destination('performerSelf', 'Performer Profile', AppIcons.performer, ['performer', 'shadow', 'self']),
        ),
        ...gated(
          hasShutternaut || hasShutternautManager || hasTwitarrTeam,
          destination('shutternauts', 'Shutternauts', AppIcons.shutternaut, ['shutternauts']),
        ),
        ...gated(
          hasAccountManager || hasTwitarrTeam,
          destination('regCodes', 'Registration Codes', AppIcons.registrationCode, ['admin', 'regcodes']),
        ),
        ...gated(
          hasHuntManager || hasTwitarrTeam,
          destination('huntManage', 'Manage Puzzle Hunts', AppIcons.hunts, ['admin', 'hunts']),
        ),
        ...gated(
          canAccessCommunitySupport,
          destination('communitySupport', 'Community Support', AppIcons.communitySupport, ['communitysupport'], {
            badge: inputs.communitySupportBadge,
          }),
        ),
        ...gated(
          hasModerator,
          destination('moderator', 'Moderator Actions', AppIcons.moderator, ['moderator'], {
            badge: inputs.moderatorBadge,
          }),
        ),
        ...gated(
          hasTwitarrTeam,
          destination('admin', 'Server Admin', AppIcons.admin, ['admin'], {
            badge: inputs.serverAdminBadge,
          }),
        ),
      ],
    },
    {
      title: 'Advanced',
      items: [
        destination('settings', 'Settings', AppIcons.settings, ['settings']),
        {key: 'site', label: 'Twitarr Web UI', icon: AppIcons.webview, kind: 'site'},
      ],
    },
  ];
};
