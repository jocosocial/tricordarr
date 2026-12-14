import fs from 'fs';
import path from 'path';

import React from 'react';

import {
  DESTINATION_KEYS,
  DESTINATION_SCREENS,
  getDestinationBackAction,
  isForeignDestinationRoot,
  PUSHED_DESTINATION_ROOTS,
  TAB_BACK_BEHAVIOR,
} from '#src/Libraries/Drawer/Destinations';
import {pushableRoutes} from '#src/Libraries/RouteDefinitions';
import {withoutForeignDestinationRoots} from '#src/Navigation/Stacks/Destination/DestinationScreens';

const Screen = (() => null) as React.ComponentType<any>;

const registeredNames = (elements: React.ReactNode): string[] =>
  React.Children.toArray(elements).flatMap(child =>
    React.isValidElement<{name?: string}>(child) && child.props.name ? [child.props.name] : [],
  );

/**
 * What a stack registers for a screen list holding every destination root beside a content screen. The real lists
 * (CommonScreens, MainDestinationScreens) apply this same filter on their way out; the source test below checks that.
 */
const stackScreens = (ownRoot?: string): string[] =>
  registeredNames(
    withoutForeignDestinationRoots(
      <>
        {DESTINATION_KEYS.map(key => (
          <Screen key={key} name={DESTINATION_SCREENS[key]} />
        ))}
        <Screen name={'ForumThreadScreen'} />
      </>,
      ownRoot,
    ),
  );

const allRoots = DESTINATION_KEYS.map(key => DESTINATION_SCREENS[key] as string);
const exclusiveRoots = DESTINATION_KEYS.filter(key => !PUSHED_DESTINATION_ROOTS.includes(key)).map(
  key => DESTINATION_SCREENS[key] as string,
);

describe('destination roots have one home', () => {
  it('registers no exclusive destination root in a stack that is not its own tab', () => {
    const names = stackScreens(undefined);
    expect(names.filter(name => exclusiveRoots.includes(name))).toEqual([]);
    // Today's stack, and every main tab's, are built this way: no ownRoot.
    expect(names).toContain('ForumThreadScreen');
  });

  it('registers a destination root in its own tab, and no other exclusive root there', () => {
    for (const key of DESTINATION_KEYS) {
      const root = DESTINATION_SCREENS[key] as string;
      const names = stackScreens(root);
      expect(names).toContain(root);
      expect(names.filter(name => exclusiveRoots.includes(name) && name !== root)).toEqual([]);
    }
  });

  it('keeps the roots that content screens push registered everywhere', () => {
    for (const key of PUSHED_DESTINATION_ROOTS) {
      expect(stackScreens(undefined)).toContain(DESTINATION_SCREENS[key]);
    }
  });

  it('filters in the lists every stack registers its screens from', () => {
    for (const file of ['Common/CommonScreens.tsx', 'Main/MainDestinationScreens.tsx']) {
      const source = fs.readFileSync(path.join(__dirname, '..', '..', 'src', 'Navigation', 'Stacks', file), 'utf8');
      expect(source).toMatch(/return withoutForeignDestinationRoots\(/);
    }
  });

  it('does not treat a destination child or content screen as a foreign root', () => {
    expect(isForeignDestinationRoot('ForumThreadScreen')).toBe(false);
    expect(isForeignDestinationRoot('ModeratorHomeScreen')).toBe(true);
    expect(isForeignDestinationRoot('ModeratorHomeScreen', 'ModeratorHomeScreen')).toBe(false);
  });

  it('does not offer an exclusive destination root to the in-app link push', () => {
    const pushable = pushableRoutes.map(route => route.screen as string);
    expect(pushable.filter(name => exclusiveRoots.includes(name))).toEqual([]);
  });

  it('has no code that pushes an exclusive destination root onto a stack', () => {
    const rootNames = Object.entries({
      ...require('#src/Navigation/Stacks/Common/CommonStackComponents'),
      ...require('#src/Navigation/Stacks/Main/MainStackComponents'),
    })
      .flatMap(([, components]) => Object.entries(components as Record<string, string>))
      .filter(([, value]) => exclusiveRoots.includes(value))
      .map(([member]) => member);
    expect(rootNames.length).toBe(exclusiveRoots.length);
    const pushPattern = new RegExp(
      `(\\.push\\(|navComponent=\\{)\\s*(Common|Main)StackComponents\\.(${rootNames.join('|')})\\b`,
    );
    const offenders: string[] = [];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, {withFileTypes: true})) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) {
          walk(full);
        } else if (/\.tsx?$/.test(entry.name) && pushPattern.test(fs.readFileSync(full, 'utf8'))) {
          offenders.push(full);
        }
      }
    };
    walk(path.join(__dirname, '..', '..', 'src'));
    expect(offenders).toEqual([]);
    expect(allRoots.length).toBeGreaterThan(0);
  });
});

describe('destination back', () => {
  it('goes back through the tab history when there is some, else opens Today', () => {
    expect(getDestinationBackAction(2)).toBe('goBack');
    expect(getDestinationBackAction(5)).toBe('goBack');
    expect(getDestinationBackAction(1)).toBe('today');
    expect(getDestinationBackAction(0)).toBe('today');
  });

  it('uses the history back behavior', () => {
    expect(TAB_BACK_BEHAVIOR).toBe('history');
  });
});
