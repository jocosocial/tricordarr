import type {TextStyle} from 'react-native';

import {AppIcons} from '#src/Enums/Icons';
import {type DestinationKey, isDestinationKey} from '#src/Libraries/Drawer/Destinations';
import {type NavChrome, navChromeShowsTabsInDrawer} from '#src/Libraries/Layout/ShellLayout';
import {appUrl} from '#src/Libraries/UrlParser';

/**
 * The drawer's rows as data, so the modal drawer and the docked rail render the same sections with the same
 * role gating. Every in-app destination row opens its hidden destination tab (Layout.md section 7.2); the Main
 * section's rows are the five tabs and switch tabs instead (Layout.md section 7.1).
 */

export type DrawerItemKind =
  /** A top-level place with a hidden tab of its own (`destination`), such as Photo Stream. */
  | 'destination'
  /** A root-stack screen that covers the shell (Lighter's fullscreen video). Opens through its URL. */
  | 'link'
  /** The Twitarr Web UI. Opens through a fresh timestamped site URL; */
  | 'site'
  /** One of the five tabs, in the Main section. Switches tabs with tab semantics instead of opening a URL. */
  | 'tab';

export interface DrawerItem {
  /** Stable identity. */
  key: string;
  label: string;
  icon: string;
  kind: DrawerItemKind;
  /**
   * The deep link that opens it (`link`, and a `destination` before the tab navigator is ready). Absent for `site`,
   * whose URL is built at press time.
   */
  url?: string;
  /** `destination` rows: the destination whose hidden tab the row opens, and is drawn active while it is focused. */
  destination?: DestinationKey;
  /** Count shown on the row. Omitted or zero shows nothing. */
  badge?: number;
  /** Style for the badge when it is not the default one, such as a warning color. */
  badgeStyle?: TextStyle;
  /** `tab` rows: the tab navigator's route name, which the press handler looks the tab up by. */
  tabRoute?: string;
  /** The row to draw active: the focused tab (`tab`), or the destination whose tab is focused. */
  active?: boolean;
}

export interface DrawerSection {
  title: string;
  items: DrawerItem[];
}

/** One tab as the drawer's Main section needs it, from the tab navigator's descriptors. */
export interface DrawerTabInput {
  routeName: string;
  label: string;
  /** The icon for the tab's current state (the filled one when focused). */
  icon: string;
  badge?: number;
  /** Style for the badge when it is not the default one (the tab's `tabBarBadgeStyle`). */
  badgeStyle?: TextStyle;
  focused: boolean;
}

export interface DrawerSectionInputs {
  /**
   * The navigation chrome. The Main section (the five tabs) is emitted wherever no bottom bar shows them: the drawer
   * chrome and the rail, never compact.
   */
  navChrome: NavChrome;
  /** The tabs, in navigator order. Empty until the tab navigator has mounted. */
  tabs: DrawerTabInput[];
  /** The destination whose hidden tab is focused, which draws its row active. Undefined while a main tab is. */
  activeDestination?: DestinationKey;
  hasVerified: boolean;
  hasTwitarrTeam: boolean;
  hasModerator: boolean;
  hasShutternaut: boolean;
  hasShutternautManager: boolean;
  hasAccountManager: boolean;
  hasHuntManager: boolean;
  hasPerformerSelfEditor: boolean;
  canAccessCommunitySupport: boolean;
  /** Dining menus are available: experiments are on and the server provides a menu content base URL. */
  enableDiningMenus: boolean;
  /** The signed-in user's username, shown on the profile row. */
  username?: string;
  communitySupportBadge: number;
  moderatorBadge: number;
  serverAdminBadge: number;
}

/**
 * Builds destination rows for a user: each carries its deep link and its destination (the row key, when it is one), and
 * is active while that destination's tab is focused (`activeDestination`).
 */
const makeDestination =
  (activeDestination: DestinationKey | undefined) =>
  (key: string, label: string, icon: string, urlParts: string[], extra?: Pick<DrawerItem, 'badge'>): DrawerItem => ({
    key,
    label,
    icon,
    kind: 'destination',
    url: appUrl(...urlParts),
    destination: isDestinationKey(key) ? key : undefined,
    active: activeDestination !== undefined && key === activeDestination,
    badge: extra?.badge,
  });

/**
 * The Main section's rows: the five tabs with their badges (and any badge style), the focused one active.
 */
const tabItems = (tabs: DrawerTabInput[]): DrawerItem[] =>
  tabs.map(tab => ({
    key: `tab-${tab.routeName}`,
    label: tab.label,
    icon: tab.icon,
    kind: 'tab',
    badge: tab.badge,
    badgeStyle: tab.badgeStyle,
    tabRoute: tab.routeName,
    active: tab.focused,
  }));

/**
 * The drawer's sections and rows for a user, in display order. Rows the user's roles do not allow are left out. Main
 * comes first and only where `navChrome` has no bottom bar. Does not include the version footer, which the renderers
 * add.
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
    enableDiningMenus,
  } = inputs;
  const gated = (show: boolean, item: DrawerItem): DrawerItem[] => (show ? [item] : []);
  const destination = makeDestination(inputs.activeDestination);

  const main: DrawerSection[] =
    navChromeShowsTabsInDrawer(inputs.navChrome) && inputs.tabs.length > 0
      ? [{title: 'Main', items: tabItems(inputs.tabs)}]
      : [];

  return [
    ...main,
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
        ...gated(enableDiningMenus, destination('diningMenus', 'Dining Menus', AppIcons.dining, ['dining'])),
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
