import type {DrawerItem, DrawerSection} from '#src/Libraries/Drawer/DrawerSections';

/**
 * One line of the rail's scrolling list (Layout.md section 7.2): a destination, the thin divider between sections, or
 * (only when the rail is expanded) a section's header.
 */
export type RailEntry =
  | {kind: 'item'; key: string; item: DrawerItem}
  | {kind: 'divider'; key: string}
  | {kind: 'header'; key: string; title: string};

/** A drawer item the rail pins in its footer instead of listing it in the scrolling list. */
export interface RailPinnedSpec {
  /** Key of the drawer item. */
  key: string;
  /** testID of its footer row. */
  testID: string;
}

/** The items pinned in the rail's footer, top to bottom (above Notifications and Account). */
export const RAIL_PINNED_ITEMS: RailPinnedSpec[] = [
  {key: 'help', testID: 'navigationRailHelp-button'},
  {key: 'settings', testID: 'navigationRailSettings-button'},
];

/** A pinned drawer item with the testID of its footer row. */
export interface RailPinnedItem {
  item: DrawerItem;
  testID: string;
}

/**
 * The drawer items the rail pins in its fixed footer, in footer order, each with its row testID. An item no section
 * has is left out.
 */
export const findRailPinnedItems = (sections: DrawerSection[]): RailPinnedItem[] => {
  const all = sections.flatMap(section => section.items);
  return RAIL_PINNED_ITEMS.flatMap(spec => {
    const item = all.find(candidate => candidate.key === spec.key);
    return item ? [{item, testID: spec.testID}] : [];
  });
};

/**
 * The rail's rows from the drawer's sections: every destination except the pinned footer items, the Main tabs first.
 * Sections with no rows are left out. A divider separates consecutive sections, and an expanded rail also titles each section with a header. Collapsed,
 * there is no room for a title so the divider alone marks the break.
 */
export const buildRailEntries = (sections: DrawerSection[], expanded: boolean): RailEntry[] => {
  const entries: RailEntry[] = [];
  sections
    .map(section => ({
      ...section,
      items: section.items.filter(item => !RAIL_PINNED_ITEMS.some(spec => spec.key === item.key)),
    }))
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
