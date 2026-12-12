import type {DrawerItem, DrawerSection} from '#src/Libraries/Drawer/DrawerSections';
import {buildRailEntries, findRailPinnedItems} from '#src/Libraries/Drawer/RailEntries';

const item = (key: string): DrawerItem => ({key, label: key, icon: 'home', kind: 'destination'});
const sections: DrawerSection[] = [
  {title: 'Main', items: [item('today'), item('forums')]},
  {title: 'Empty', items: []},
  {title: 'Community', items: [item('directory')]},
  {title: 'Documentation', items: [item('faq'), item('help')]},
  {title: 'Advanced', items: [item('settings')]},
];

describe('buildRailEntries', () => {
  it('lists every destination in order with a titled band between sections and none above the first', () => {
    const entries = buildRailEntries(sections);
    expect(entries.map(entry => (entry.kind === 'item' ? entry.item.key : `band:${entry.title}`))).toEqual([
      'today',
      'forums',
      'band:Community',
      'directory',
      'band:Documentation',
      'faq',
    ]);
  });

  it('skips sections with no rows, and has unique keys', () => {
    const keys = buildRailEntries(sections).map(entry => entry.key);
    expect(new Set(keys).size).toBe(keys.length);
    expect(keys).not.toContain('band-Empty');
  });

  it('leaves the pinned items out of the list and finds them in footer order', () => {
    const keys = buildRailEntries(sections).map(entry => entry.key);
    expect(keys).not.toContain('settings');
    expect(keys).not.toContain('help');
    expect(keys).not.toContain('band-Advanced');
    expect(findRailPinnedItems(sections).map(pinned => [pinned.item.key, pinned.testID])).toEqual([
      ['help', 'navigationRailHelp-button'],
      ['settings', 'navigationRailSettings-button'],
    ]);
    expect(findRailPinnedItems([])).toEqual([]);
  });

  it('is empty with no sections', () => {
    expect(buildRailEntries([])).toEqual([]);
  });
});
