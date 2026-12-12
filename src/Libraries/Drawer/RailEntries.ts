import type {DrawerItem, DrawerSection} from '#src/Libraries/Drawer/DrawerSections';

/**
 * One line of the rail's scrolling list (Layout.md section 7.2): a destination, the thin divider between sections, or
 * (only when the rail is expanded) a section's header.
 */
export type RailEntry =
  | {kind: 'item'; key: string; item: DrawerItem}
  | {kind: 'divider'; key: string}
  | {kind: 'header'; key: string; title: string};

/** Key of the drawer item the rail pins in its footer instead of listing it in the scrolling list. */
export const RAIL_FOOTER_SETTINGS_KEY = 'settings';

/**
 * The Settings drawer item, which the rail pins in its fixed footer (above Notifications and Account) rather than in
 * the scrolling list. Undefined when no section has it.
 */
export const findRailSettingsItem = (sections: DrawerSection[]): DrawerItem | undefined =>
  sections.flatMap(section => section.items).find(item => item.key === RAIL_FOOTER_SETTINGS_KEY);

/**
 * The rail's rows from the drawer's sections: every destination except Settings (pinned in the footer), the Main tabs
 * first. Sections with no rows are left
 * out. A divider separates consecutive sections, and an expanded rail also titles each section with a header. Collapsed,
 * there is no room for a title so the divider alone marks the break.
 */
export const buildRailEntries = (sections: DrawerSection[], expanded: boolean): RailEntry[] => {
  const entries: RailEntry[] = [];
  sections
    .map(section => ({...section, items: section.items.filter(item => item.key !== RAIL_FOOTER_SETTINGS_KEY)}))
    .filter(section => section.items.length > 0)
    .forEach((section, index) => {
      if (index > 0) {
        entries.push({kind: 'divider', key: `divider-${section.title}`});
      }
      if (expanded) {
        entries.push({kind: 'header', key: `header-${section.title}`, title: section.title});
      }
      section.items.forEach(item => entries.push({kind: 'item', key: item.key, item}));
    });
  return entries;
};
