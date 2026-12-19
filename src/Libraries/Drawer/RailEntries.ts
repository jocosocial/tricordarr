import type {DrawerItem, DrawerSection} from '#src/Libraries/Drawer/DrawerSections';

/**
 * One line of the rail's scrolling list (Layout.md section 7.1): a destination, or the fixed-height band between two
 * sections (a hairline, labelled with the section's title that follows it). The band is the same in every rail state.
 */
export type RailEntry = {kind: 'item'; key: string; item: DrawerItem} | {kind: 'band'; key: string; title: string};

/** A drawer item the rail pins in its footer instead of listing it in the scrolling list. */
export interface RailPinnedSpec {
  /** Key of the drawer item. */
  key: string;
  /** testID of its footer row. */
  testID: string;
}

/** The drawer items pinned in the rail's footer, top to bottom, above the footer's own menus. */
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
 * Sections with no rows are left out. A band, titled with the section it introduces, sits between consecutive sections;
 * the first section has none above it. The list does not depend on whether the rail is expanded, so no row moves when
 * it opens or closes.
 */
export const buildRailEntries = (sections: DrawerSection[]): RailEntry[] => {
  const entries: RailEntry[] = [];
  sections
    .map(section => ({
      ...section,
      items: section.items.filter(item => !RAIL_PINNED_ITEMS.some(spec => spec.key === item.key)),
    }))
    .filter(section => section.items.length > 0)
    .forEach((section, index) => {
      if (index > 0) {
        entries.push({kind: 'band', key: `band-${section.title}`, title: section.title});
      }
      section.items.forEach(item => entries.push({kind: 'item', key: item.key, item}));
    });
  return entries;
};
