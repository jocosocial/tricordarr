import {readdirSync, readFileSync} from 'fs';
import {join} from 'path';

/**
 * Hermes (the React Native JS engine) does not support the RegExp `v` (unicodeSets) flag. Node does, so
 * Jest and the type checker pass while the app throws "Invalid RegExp: Invalid flags" at launch, before
 * any component registers. node-ical 0.27.x builds its content-line regexes with `new RegExp(..., 'v')`;
 * patches/node-ical+*.patch rewrites those to `u`. This guards the patched sources so a node-ical bump
 * that reintroduces the flag fails here instead of on a device.
 *
 * Only the ESM sources (`node-ical.js`, `ical.js`, `lib/*.js`) are checked. Metro resolves the package's
 * `import` export; `node-ical.cjs` is the prebuilt `require` bundle, is full of `v` flags, and is not
 * loaded by the app. If Metro's resolution ever switches to `require`, this test must cover it and the
 * patch must change too.
 */
const NODE_ICAL_DIR = join(__dirname, '../../node_modules/node-ical');

// `new RegExp(<pattern>, '<flags>')` where the flags string contains `v`. Static literals (`/x/v`) are
// not covered: hermesc rejects those at bundle time.
const DYNAMIC_V_FLAG = /RegExp\(.*,\s*(['"`])[dgimsuy]*v[dgimsuyv]*\1\s*\)/;

/**
 * Collect every .js source file under a directory, skipping nested node_modules.
 */
const listSources = (dir: string): string[] =>
  readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      return entry.name === 'node_modules' ? [] : listSources(path);
    }
    return /\.js$/.test(entry.name) ? [path] : [];
  });

describe('node-ical Hermes compatibility', () => {
  it('builds no RegExp with the unsupported v flag', () => {
    const offenders = listSources(NODE_ICAL_DIR).flatMap(file =>
      readFileSync(file, 'utf8')
        .split('\n')
        .map((line, index) => ({file, line, number: index + 1}))
        .filter(({line}) => DYNAMIC_V_FLAG.test(line))
        .map(({file: f, number, line}) => `${f.replace(NODE_ICAL_DIR, 'node-ical')}:${number}: ${line.trim()}`),
    );
    expect(offenders).toEqual([]);
  });
});
