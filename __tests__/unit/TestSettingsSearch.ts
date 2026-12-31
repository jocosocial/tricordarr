import * as fs from 'fs';
import * as path from 'path';

import * as ts from 'typescript';

jest.mock('#src/Libraries/Logger', () => ({
  createLogger: () => ({debug: jest.fn(), info: jest.fn(), warn: jest.fn(), error: jest.fn()}),
}));
jest.mock('#src/Libraries/Notifications/Push/PushAccounts', () => ({getCurrentPushAccountID: jest.fn()}));
jest.mock('#specs/NativeTricordarrModule', () => ({}));

import {resolveInAppLink} from '#src/Libraries/InAppLink';
import {
  isSettingHighlighted,
  requestSettingHighlight,
  subscribeSettingHighlight,
} from '#src/Libraries/Settings/SettingHighlight';
import {SETTINGS_CATALOG, type SettingsViewer, visibleSettings} from '#src/Libraries/Settings/SettingsCatalog';
import {searchSettings, settingLocation} from '#src/Libraries/Settings/SettingsSearch';

const viewer: SettingsViewer = {developer: false, signedIn: true, platform: 'ios'};

/** What a search shows, each as "title" for a page or "title (where)" for a setting. */
const search = (query: string, as: Partial<SettingsViewer> = {}) =>
  searchSettings(visibleSettings({...viewer, ...as}), query).map(result =>
    result.setting ? `${result.setting.title} (${settingLocation(result)})` : result.page.title,
  );

describe('searchSettings', () => {
  it('finds a setting by its label and says which page it is on', () => {
    expect(search('dark mode')[0]).toBe('Dark Mode (Appearance)');
  });

  it('puts a page whose name matches before what only mentions the word', () => {
    const results = search('appear');
    expect(results[0]).toBe('Appearance');
    expect(results).toContain('Today Settings');
  });

  it('finds a setting by a word that is not on the page', () => {
    expect(search('font')).toEqual(['Text Size (Appearance)']);
  });

  it('finds a setting by its help text', () => {
    expect(search('left-handed')).toEqual(['Reverse Swipe Orientation (Appearance)']);
  });

  it('needs every word, in any order, and lets the page name be one of them', () => {
    expect(search('gallery image')).toContain('Gallery View (Image Settings)');
    expect(search('gallery zebra')).toEqual([]);
  });

  it('ignores letter case, hyphens and how a compound is spaced', () => {
    expect(search('WI-FI')).toEqual(['WiFi Networks (Background Worker)']);
    expect(search('timezone warnings')).toContain('Time Zone Warnings (Today Settings)');
    expect(search('time zone warnings')).toContain('Silence Timezone Warnings (Time)');
    expect(search('auto save')).toContain('Auto-Save Taken Photos (Image Settings)');
  });

  it('does not match a short word inside another', () => {
    expect(search('ark')).toEqual([]);
  });

  it('finds nothing for blank text', () => {
    expect(search('   ')).toEqual([]);
    expect(search('-')).toEqual([]);
  });

  it('leaves out what the viewer cannot see', () => {
    expect(search('sockets')).not.toContain('Sockets');
    expect(search('sockets', {developer: true})).toContain('Sockets');
    expect(search('stale time')).toEqual([]);
    expect(search('stale time', {developer: true})).toContain('Stale Time (Query Client)');
    expect(search('wifi', {platform: 'android'})).toEqual([]);
    expect(search('battery optimization')).toEqual([]);
    expect(search('change password')).toEqual(['Change Password']);
    expect(search('change password', {signedIn: false})).toEqual([]);
  });
});

describe('setting highlight', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('is for one setting on one screen, and ends by itself', () => {
    const listener = jest.fn();
    const unsubscribe = subscribeSettingHighlight(listener);
    requestSettingHighlight({screen: 'ImageSettingsScreen', id: 'imageGalleryView-switch'});
    expect(isSettingHighlighted('ImageSettingsScreen', 'imageGalleryView-switch')).toBe(true);
    expect(isSettingHighlighted('ForumSettingsScreen', 'imageGalleryView-switch')).toBe(false);
    expect(isSettingHighlighted(undefined, 'imageGalleryView-switch')).toBe(false);
    jest.runAllTimers();
    expect(isSettingHighlighted('ImageSettingsScreen', 'imageGalleryView-switch')).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it('gives a second request its full time', () => {
    requestSettingHighlight({screen: 'A', id: 'one'});
    jest.advanceTimersByTime(2000);
    requestSettingHighlight({screen: 'A', id: 'two'});
    jest.advanceTimersByTime(2000);
    expect(isSettingHighlighted('A', 'two')).toBe(true);
    jest.runAllTimers();
  });
});

const SRC = path.join(__dirname, '../../src');

/** The files that draw each page's rows, by the page's title. */
const PAGE_SOURCES: Record<string, string[]> = {
  Appearance: ['Screens/Settings/AppearanceSettingsScreen.tsx'],
  'Push Notifications': ['Screens/Settings/Notifications/PushNotificationSettingsScreen.tsx'],
  'Background Worker': [
    'Components/Views/Settings/BackgroundConnectionSettingsAndroidView.tsx',
    'Components/Views/Settings/BackgroundConnectionSettingsIOSView.tsx',
  ],
  Polling: ['Components/Forms/Settings/NotificationPollingSettingsForm.tsx'],
  'Chat Settings': ['Screens/Settings/ChatSettingsScreen.tsx'],
  'Forum Settings': ['Screens/Settings/Content/ForumSettingsScreen.tsx'],
  'Image Settings': ['Screens/Settings/Content/ImageSettingsScreen.tsx'],
  'LFG Settings': ['Screens/LFG/LfgSettingsScreen.tsx'],
  'Schedule Settings': ['Screens/Event/EventSettingsScreen.tsx'],
  'Share Settings': ['Screens/Settings/Content/ShareSettingsScreen.tsx'],
  'Today Settings': ['Screens/Settings/Content/TodaySettingsScreen.tsx'],
  Logging: ['Screens/Settings/LoggingSettingsScreen.tsx'],
  Time: ['Screens/Settings/Config/TimeSettingsScreen.tsx'],
  'Cruise Settings': ['Screens/Settings/Developer/CruiseSettingsScreen.tsx'],
  'Manage Features': ['Screens/Settings/Developer/FeatureSettingsScreen.tsx'],
  'Query Client': [
    'Screens/Settings/Developer/QuerySettingsScreen.tsx',
    'Components/Forms/Settings/QuerySettingsForm.tsx',
  ],
  Sockets: ['Screens/Settings/SocketSettingsScreen.tsx'],
};

/** Files with rows that aren't settings: previews of the controls, and the server picker, which is all of its page. */
const NOT_SETTINGS = [
  'Screens/Settings/Developer/FormGalleryScreen.tsx',
  'Screens/Settings/Developer/TextGalleryScreen.tsx',
  'Components/Forms/Settings/ServerUrlSettingForm.tsx',
];

const ROW_COMPONENTS = ['SwitchRow', 'BooleanField', 'SliderRow', 'SliderField', 'PickerField'];

interface SourceRow {
  id: string;
  /** Absent for a `SettingAnchor`, which has no label of its own. */
  title?: string;
  description?: string;
}

/** The start of a string expression that is written out in the source, or undefined if it is worked out. */
const literalText = (node: ts.Expression | undefined): string | undefined => {
  if (!node) {
    return undefined;
  }
  if (ts.isStringLiteralLike(node)) {
    return node.text;
  }
  return ts.isBinaryExpression(node) ? literalText(node.left) : undefined;
};

/** The rows and anchors a file draws, leaving out rows whose ID or label is worked out, such as one per category. */
const readRows = (file: string): {rows: SourceRow[]; hasRows: boolean} => {
  const source = ts.createSourceFile(
    file,
    fs.readFileSync(path.join(SRC, file), 'utf8'),
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const rows: SourceRow[] = [];
  let hasRows = false;
  const visit = (node: ts.Node) => {
    if (ts.isJsxSelfClosingElement(node) || ts.isJsxOpeningElement(node)) {
      const name = node.tagName.getText();
      const prop = (wanted: string) => {
        const attribute = node.attributes.properties.find(p => ts.isJsxAttribute(p) && p.name.getText() === wanted);
        const value = attribute && ts.isJsxAttribute(attribute) ? attribute.initializer : undefined;
        return literalText(value && ts.isJsxExpression(value) ? value.expression : (value as ts.Expression));
      };
      if (ROW_COMPONENTS.includes(name)) {
        hasRows = true;
        const [id, title] = [prop('testID'), prop('label')];
        if (id && title) {
          rows.push({id, title, description: prop('helperText')});
        }
      } else if (name === 'SettingAnchor') {
        hasRows = true;
        const id = prop('id');
        if (id) {
          rows.push({id});
        }
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(source);
  return {rows, hasRows};
};

describe('SETTINGS_CATALOG', () => {
  const pages = SETTINGS_CATALOG.flatMap(group => group.pages);

  it('opens a different screen for every page', () => {
    const screens = pages.map(page => resolveInAppLink(page.path)?.screen);
    expect(screens).not.toContain(undefined);
    expect(new Set(screens).size).toBe(pages.length);
  });

  it('knows every settings file that has rows', () => {
    const files = ['Screens/Settings', 'Components/Views/Settings', 'Components/Forms/Settings'].flatMap(directory =>
      (fs.readdirSync(path.join(SRC, directory), {recursive: true}) as string[])
        .filter(file => file.endsWith('.tsx'))
        .map(file => `${directory}/${file}`),
    );
    const known = [...Object.values(PAGE_SOURCES).flat(), ...NOT_SETTINGS];
    expect(files.filter(file => readRows(file).hasRows && !known.includes(file))).toEqual([]);
  });

  it.each(Object.entries(PAGE_SOURCES))('lists every row of %s as the page shows it', (title, files) => {
    const settings = pages.find(page => page.title === title)?.settings ?? [];
    files
      .flatMap(file => readRows(file).rows)
      .forEach(row => {
        const setting = settings.find(candidate => candidate.id === row.id);
        expect({id: setting?.id, title: setting?.title, description: setting?.description}).toEqual({
          id: row.id,
          title: row.title ?? setting?.title,
          description: row.title ? row.description : setting?.description,
        });
      });
  });

  it('points only at rows that exist', () => {
    // Rows made from a list have worked out IDs, which the list itself guarantees.
    const generated = /^todayCard-|^\w+-switch$/;
    pages.forEach(page => {
      const ids = (PAGE_SOURCES[page.title] ?? []).flatMap(file => readRows(file).rows.map(row => row.id));
      const hasGenerated = ['Push Notifications', 'Today Settings'].includes(page.title);
      const missing = (page.settings ?? [])
        .flatMap(setting => (setting.id ? [setting.id] : []))
        .filter(id => !ids.includes(id) && !(hasGenerated && generated.test(id)));
      expect([page.title, missing]).toEqual([page.title, []]);
    });
  });
});
