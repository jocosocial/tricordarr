import {AppIcons} from '#src/Enums/Icons';
import {appUrl} from '#src/Libraries/UrlParser';
import {CommonStackComponents} from '#src/Navigation/Stacks/Common/CommonStackComponents';
import {MainStackComponents} from '#src/Navigation/Stacks/Main/MainStackComponents';
import {SettingsStackScreenComponents} from '#src/Navigation/Stacks/Settings/SettingsStackComponents';

/**
 * The drawer's rows as data, so the modal drawer (compact) and the expanded rail (medium, expanded) render the same
 * sections with the same role gating. Layout.md section 7.4.
 */

/** A route in the More tab's stack: the root screen a destination opens. */
export interface DrawerRoute {
  name: string;
  params?: object;
}

export type DrawerItemKind =
  /** A screen in the More tab's stack. On compact it opens through its URL like every other deep link. */
  | 'destination'
  /** A root-stack screen that covers the shell (Lighter's fullscreen video). Opens through its URL; no active state. */
  | 'link'
  /** The Twitarr Web UI. Opens through a fresh timestamped site URL; no active state. */
  | 'site';

export interface DrawerItem {
  /** Stable identity, also the rail's active-state key. */
  key: string;
  label: string;
  icon: string;
  kind: DrawerItemKind;
  /** The deep link that opens it on compact (and for `link`). Absent for `site`, whose URL is built at press time. */
  url?: string;
  /** The root screen it opens in the More tab. Only `destination` rows have one. */
  route?: DrawerRoute;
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
  routeName: string,
  urlParts: string[],
  extra?: Pick<DrawerItem, 'badge'> & {routeParams?: object},
): DrawerItem => ({
  key,
  label,
  icon,
  kind: 'destination',
  url: appUrl(...urlParts),
  route: {name: routeName, params: extra?.routeParams},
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
          destination(
            'profile',
            `Your Profile (${inputs.username ?? ''})`,
            AppIcons.profile,
            CommonStackComponents.userSelfProfileScreen,
            ['profile'],
          ),
        ),
        ...gated(
          hasVerified,
          destination('directory', 'Directory', AppIcons.group, MainStackComponents.userDirectoryScreen, ['users']),
        ),
        ...gated(
          hasVerified,
          destination('favorites', 'Favorite Users', AppIcons.userFavorite, CommonStackComponents.usersList, [
            'favorites',
          ]),
        ),
        destination('performers', 'Performers', AppIcons.performer, MainStackComponents.performerListScreen, [
          'performers',
        ]),
        destination(
          'quartermaster',
          'Quartermastarr',
          AppIcons.quartermaster,
          MainStackComponents.quartermasterListScreen,
          ['quartermaster'],
        ),
      ],
    },
    {
      title: 'Entertainment',
      items: [
        ...gated(
          hasVerified,
          destination('photostream', 'Photo Stream', AppIcons.photostream, MainStackComponents.photostreamScreen, [
            'photostream',
          ]),
        ),
        ...gated(
          hasVerified,
          destination(
            'microkaraoke',
            'Micro Karaoke',
            AppIcons.microKaraoke,
            MainStackComponents.microKaraokeListScreen,
            ['microkaraoke'],
          ),
        ),
        destination('boardgames', 'Board Games', AppIcons.games, MainStackComponents.boardgameListScreen, [
          'boardgames',
        ]),
        destination('karaoke', 'Karaoke', AppIcons.karaoke, MainStackComponents.karaokePerformanceListScreen, [
          'karaoke',
        ]),
        {
          key: 'lighter',
          label: 'Lighter',
          icon: AppIcons.lighter,
          kind: 'link',
          url: appUrl('lighter'),
        },
        destination('dailyThemes', 'Daily Themes', AppIcons.dailyTheme, CommonStackComponents.dailyThemesScreen, [
          'dailyThemes',
        ]),
        destination('hunts', 'Puzzle Hunts', AppIcons.hunts, MainStackComponents.huntListScreen, ['hunts']),
      ],
    },
    {
      title: 'Documentation',
      items: [
        destination('map', 'Deck Map', AppIcons.map, CommonStackComponents.mapScreen, ['map']),
        destination('time', 'Time Zones', AppIcons.time, CommonStackComponents.mainTimeZoneScreen, ['time']),
        destination('faq', 'JoCo Cruise FAQ', AppIcons.faq, MainStackComponents.faqScreen, ['faq']),
        destination('codeOfConduct', 'Code of Conduct', AppIcons.codeofconduct, MainStackComponents.conductScreen, [
          'codeOfConduct',
        ]),
        destination('help', 'Help Manual', AppIcons.help, CommonStackComponents.helpIndexScreen, ['help']),
      ],
    },
    {
      title: 'Special Roles',
      items: [
        destination(
          'eventFeedback',
          'Shadow Event Host Form',
          AppIcons.feedback,
          CommonStackComponents.eventFeedbackSelectScreen,
          ['eventfeedback'],
        ),
        ...gated(
          hasPerformerSelfEditor || hasTwitarrTeam,
          destination(
            'performerSelf',
            'Performer Profile',
            AppIcons.performer,
            CommonStackComponents.performerSelfScreen,
            ['performer', 'shadow', 'self'],
          ),
        ),
        ...gated(
          hasShutternaut || hasShutternautManager || hasTwitarrTeam,
          destination(
            'shutternauts',
            'Shutternauts',
            AppIcons.shutternaut,
            CommonStackComponents.shutternautHomeScreen,
            ['shutternauts'],
          ),
        ),
        ...gated(
          hasAccountManager || hasTwitarrTeam,
          destination(
            'regCodes',
            'Registration Codes',
            AppIcons.registrationCode,
            CommonStackComponents.regCodeManageScreen,
            ['admin', 'regcodes'],
          ),
        ),
        ...gated(
          hasHuntManager || hasTwitarrTeam,
          destination('huntManage', 'Manage Puzzle Hunts', AppIcons.hunts, CommonStackComponents.huntManageScreen, [
            'admin',
            'hunts',
          ]),
        ),
        ...gated(
          canAccessCommunitySupport,
          destination(
            'communitySupport',
            'Community Support',
            AppIcons.communitySupport,
            CommonStackComponents.communitySupportHomeScreen,
            ['communitysupport'],
            {badge: inputs.communitySupportBadge},
          ),
        ),
        ...gated(
          hasModerator,
          destination(
            'moderator',
            'Moderator Actions',
            AppIcons.moderator,
            CommonStackComponents.moderatorHomeScreen,
            ['moderator'],
            {badge: inputs.moderatorBadge},
          ),
        ),
        ...gated(
          hasTwitarrTeam,
          destination('admin', 'Server Admin', AppIcons.admin, CommonStackComponents.adminScreen, ['admin'], {
            badge: inputs.serverAdminBadge,
          }),
        ),
      ],
    },
    {
      title: 'Advanced',
      items: [
        destination('settings', 'Settings', AppIcons.settings, MainStackComponents.mainSettingsScreen, ['settings'], {
          routeParams: {screen: SettingsStackScreenComponents.settings},
        }),
        {key: 'site', label: 'Twitarr Web UI', icon: AppIcons.webview, kind: 'site'},
      ],
    },
  ];
};

/**
 * The rows that open a screen in the More tab, from the drawer sections with every role granted. The route to item
 * map the rail's active state reads, so it must not depend on the current user's roles.
 */
const allDestinations = (): DrawerItem[] =>
  buildDrawerSections({
    hasVerified: true,
    hasTwitarrTeam: true,
    hasModerator: true,
    hasShutternaut: true,
    hasShutternautManager: true,
    hasAccountManager: true,
    hasHuntManager: true,
    hasPerformerSelfEditor: true,
    canAccessCommunitySupport: true,
    communitySupportBadge: 0,
    moderatorBadge: 0,
    serverAdminBadge: 0,
  })
    .flatMap(section => section.items)
    .filter(item => item.kind === 'destination');

let routeNameToKey: Map<string, string> | undefined;

/**
 * The drawer row a route name belongs to: the rail highlights it when that route is the root of the More stack. Only
 * root screens of drawer destinations map; any other route name returns undefined.
 */
export const getDrawerItemKeyForRoute = (routeName: string | undefined): string | undefined => {
  if (!routeName) {
    return undefined;
  }
  if (!routeNameToKey) {
    routeNameToKey = new Map(
      allDestinations().flatMap((item): [string, string][] => (item.route ? [[item.route.name, item.key]] : [])),
    );
  }
  return routeNameToKey.get(routeName);
};

/** Whether a route name is the root screen of a drawer destination, so deep links to it belong in the More tab. */
export const isDrawerDestinationRoute = (routeName: string | undefined): boolean =>
  getDrawerItemKeyForRoute(routeName) !== undefined;
