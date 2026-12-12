import type {DrawerItem, DrawerSection} from '#src/Libraries/Drawer/DrawerSections';

/**
 * One line of the rail's scrolling list (Layout.md section 7.2): a destination, the thin divider between sections, or
 * (only when the rail is expanded) a section's header.
 */
export type RailEntry =
  | {kind: 'item'; key: string; item: DrawerItem}
  | {kind: 'divider'; key: string}
  | {kind: 'header'; key: string; title: string};

/**
 * The rail's rows from the drawer's sections: every destination, the Main tabs first. Sections with no rows are left
 * out. A divider separates consecutive sections, and an expanded rail also titles each section with a header. Collapsed,
 * there is no room for a title so the divider alone marks the break.
 */
export const buildRailEntries = (sections: DrawerSection[], expanded: boolean): RailEntry[] => {
  const entries: RailEntry[] = [];
  sections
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
