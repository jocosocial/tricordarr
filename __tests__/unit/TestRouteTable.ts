import fs from 'fs';
import path from 'path';

import {z} from 'zod';

import {getRouteStacks, type RouteSpec, type StackId} from '#src/Navigation/RouteTable/RouteSpec';
import {ROUTES} from '#src/Navigation/RouteTable/RouteTable';
import type {ScreenName} from '#src/Navigation/RouteTable/RouteTypes';
import * as ChatStackComponents from '#src/Navigation/Stacks/Chat/ChatStackComponents';
import * as CommonStackComponents from '#src/Navigation/Stacks/Common/CommonStackComponents';
import * as ForumStackComponents from '#src/Navigation/Stacks/Forum/ForumStackComponents';
import * as LfgStackComponents from '#src/Navigation/Stacks/Lfg/LfgStackComponents';
import * as MainStackComponents from '#src/Navigation/Stacks/Main/MainStackComponents';
import * as OobeStackComponents from '#src/Navigation/Stacks/Oobe/OobeStackComponents';
import * as RootStackComponents from '#src/Navigation/Stacks/Root/RootStackComponents';
import * as SettingsStackComponents from '#src/Navigation/Stacks/Settings/SettingsStackComponents';

/**
 * Keeps the route table (`RouteTable.ts`) in step with what the app registers. The table's type already refuses a
 * screen that a param list has and the table lacks (and the reverse); this checks the runtime half: the screen-name
 * enums and the screens each stack's source registers.
 */

const entries = Object.entries(ROUTES) as [string, RouteSpec][];

/** Every screen-name enum, by the name its stack's source uses for it. */
const enums: Record<string, Record<string, string>> = {
  ChatStackScreenComponents: ChatStackComponents.ChatStackScreenComponents,
  CommonStackComponents: CommonStackComponents.CommonStackComponents,
  ForumStackComponents: ForumStackComponents.ForumStackComponents,
  LfgStackComponents: LfgStackComponents.LfgStackComponents,
  MainStackComponents: MainStackComponents.MainStackComponents,
  OobeStackComponents: OobeStackComponents.OobeStackComponents,
  RootStackComponents: RootStackComponents.RootStackComponents,
  SettingsStackScreenComponents: SettingsStackComponents.SettingsStackScreenComponents,
};

const stacksDir = path.join(__dirname, '..', '..', 'src', 'Navigation', 'Stacks');

/** The source files that register screens, by the stack they register them in. */
const registrationSources: Record<StackId, string[]> = {
  common: ['Common/CommonScreens.tsx'],
  main: ['Main/MainStackNavigator.tsx'],
  forum: ['Forum/ForumStackNavigator.tsx'],
  chat: ['Chat/ChatStackNavigator.tsx'],
  lfg: ['Lfg/LfgStackNavigator.tsx'],
  schedule: ['Schedule/ScheduleStackNavigator.tsx'],
  settings: ['Settings/SettingsDestinationScreens.tsx'],
  oobe: ['Oobe/OobeStackNavigator.tsx'],
  root: ['Root/RootStackNavigator.tsx'],
};

/** The route names a source file registers with `<Stack>.Screen name={Enum.member}`. */
const registeredNames = (file: string): string[] =>
  [...fs.readFileSync(path.join(stacksDir, file), 'utf8').matchAll(/name=\{(\w+)\.(\w+)\}/g)].map(
    ([, enumName, member]) => {
      const value = enums[enumName]?.[member];
      if (value === undefined) {
        throw new Error(`${file} registers ${enumName}.${member}, which is not a screen-name enum member.`);
      }
      return value;
    },
  );

describe('route table', () => {
  it('has an entry for every member of every screen-name enum', () => {
    const missing = Object.values(enums)
      .flatMap(members => Object.values(members))
      .filter(name => !(name in ROUTES));
    expect(missing).toEqual([]);
  });

  it('registers exactly the screens it says each stack has', () => {
    for (const stack of Object.keys(registrationSources) as StackId[]) {
      const registered = [...new Set(registrationSources[stack].flatMap(registeredNames))].sort();
      const declared = entries
        .filter(([, spec]) => getRouteStacks(spec).includes(stack))
        .map(([screen]) => screen)
        .sort();
      expect({stack, registered}).toEqual({stack, registered: declared});
    }
  });

  it('gives no two screens the same path', () => {
    const paths = entries.flatMap(([screen, spec]) => (spec.path ? [`${spec.path} ${screen}`] : []));
    const byPath = new Map<string, string[]>();
    for (const entry of paths) {
      const [pattern, screen] = entry.split(' ');
      byPath.set(pattern, [...(byPath.get(pattern) ?? []), screen]);
    }
    expect([...byPath.entries()].filter(([, screens]) => screens.length > 1)).toEqual([]);
  });

  it('writes the params of a path and its query among the fields of the screen params schema', () => {
    const problems = entries.flatMap(([screen, spec]) => {
      if (!spec.params) {
        return [];
      }
      const schema = spec.params instanceof z.ZodOptional ? spec.params.unwrap() : spec.params;
      const fields = Object.keys((schema as z.ZodObject).shape);
      const named = [...[...(spec.path ?? '').matchAll(/:(\w+)/g)].map(match => match[1]), ...(spec.query?.keys ?? [])];
      return named.filter(name => !fields.includes(name)).map(name => `${screen}: ${name}`);
    });
    expect(problems).toEqual([]);
  });

  it('constrains only params that its path has', () => {
    const problems = entries.flatMap(([screen, spec]) => {
      const names = [...(spec.path ?? '').matchAll(/:(\w+)/g)].map(match => match[1]);
      const unknown = Object.keys(spec.constraints ?? {}).filter(name => !names.includes(name));
      const noParams = spec.uuid && names.length === 0 ? ['uuid without a param'] : [];
      return [...unknown, ...noParams].map(problem => `${screen}: ${problem}`);
    });
    expect(problems).toEqual([]);
  });

  it('has one root for each destination and each main tab, and only children of a destination that exists', () => {
    const roots = entries.flatMap(([, spec]) => (spec.place.kind === 'destination' ? [spec.place.key] : []));
    expect(roots.filter((key, index) => roots.indexOf(key) !== index)).toEqual([]);
    const tabs = entries.flatMap(([, spec]) => (spec.place.kind === 'tabRoot' ? [spec.place.tab] : []));
    expect(tabs.sort()).toEqual(['ForumsTab', 'HomeTab', 'LfgTab', 'ScheduleTab', 'SeamailTab']);
    const orphans = entries.filter(([, spec]) => spec.place.kind === 'child' && !roots.includes(spec.place.key));
    expect(orphans.map(([screen]) => screen)).toEqual([]);
  });

  it('puts a screen a link opens somewhere a link can open it', () => {
    const noPattern = entries.filter(
      ([, spec]) => spec.path === undefined && spec.linkPath === undefined && spec.place.kind === 'shared',
    );
    expect(noPattern.map(([screen]) => screen)).toEqual([]);
  });

  it('keeps developer tools and screens that need session state internal to the app', () => {
    const internal = [
      'TestErrorScreen',
      'FormGalleryScreen',
      'TodayCardGalleryScreen',
      'LogViewerScreen',
      'QueryDataSettingsScreen',
      'CheckpointPreviewSettingScreen',
      'RecoveryKeyScreen',
      'AccountRecoveryScreen',
      'ConfigServerUrlScreen',
      'OobeLocationScreen',
      'OobeServerScreen',
      'OobeAccountScreen',
      'OobeSessionScreen',
      'OobePermissionsScreen',
      'OobeFinishScreen',
      'OobePreregistrationScreen',
      'KrakenTalkCreateScreen',
      'KrakenTalkActiveCallScreen',
      'PerformerCreateScreen',
      'PhotostreamImageCreateScreen',
      'MicroKaraokeSongScreen',
    ];
    expect(internal.filter(screen => (ROUTES[screen as ScreenName] as RouteSpec).internal !== true)).toEqual([]);
  });

  it('types a screen that can open with no params as having none', () => {
    // A path that carries none of a screen's params (a create form opened by an edit screen's `create` alias, a list
    // opened bare) reaches the screen with `route.params` undefined, not {}. A schema whose keys are all optional must
    // therefore be `.optional()` itself, so the ParamList type forces the screen to read it with `?.`.
    const mistyped = entries
      .filter(([, spec]) => spec.params !== undefined && spec.nested === undefined)
      .filter(([, spec]) => spec.params?.safeParse({}).success && !spec.params.safeParse(undefined).success)
      .map(([name]) => name);
    expect(mistyped).toEqual([]);
  });
});
