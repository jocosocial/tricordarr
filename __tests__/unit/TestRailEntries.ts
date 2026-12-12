import type {DrawerItem, DrawerSection} from '#src/Libraries/Drawer/DrawerSections';
import {buildRailEntries} from '#src/Libraries/Drawer/RailEntries';

const item = (key: string): DrawerItem => ({key, label: key, icon: 'home', kind: 'destination'});
const sections: DrawerSection[] = [
  {title: 'Main', items: [item('today'), item('forums')]},
  {title: 'Empty', items: []},
  {title: 'Community', items: [item('directory')]},
  {title: 'Advanced', items: [item('settings')]},
];

describe('buildRailEntries', () => {
  it('lists every destination in order with a divider between sections, and no headers when collapsed', () => {
    expect(
      buildRailEntries(sections, false).map(entry => (entry.kind === 'item' ? entry.item.key : entry.kind)),
    ).toEqual(['today', 'forums', 'divider', 'directory', 'divider', 'settings']);
  });

  it('adds a header at the top of each section when expanded', () => {
    expect(
      buildRailEntries(sections, true).map(entry =>
        entry.kind === 'item' ? entry.item.key : entry.kind === 'header' ? `h:${entry.title}` : entry.kind,
      ),
    ).toEqual([
      'h:Main',
      'today',
      'forums',
      'divider',
      'h:Community',
      'directory',
      'divider',
      'h:Advanced',
      'settings',
    ]);
  });

  it('skips sections with no rows, and has unique keys', () => {
    const keys = buildRailEntries(sections, true).map(entry => entry.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).not.toContain('header-Empty');
  });

  it('is empty with no sections', () => {
    expect(buildRailEntries([], true)).toEqual([]);
  });
});
