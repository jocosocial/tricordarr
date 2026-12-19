#!/usr/bin/env node
/**
 * Lists the pages (GET routes) of Swiftarr's web UI from the Swift source in `Sources/swiftarr/Site`, into the
 * checked-in specs/SiteRoutes.generated.json. A unit test (__tests__/unit/TestSiteRouteCoverage.ts) checks every route
 * in it against the app's link config, so a page Swiftarr adds or renames shows up as a failing test instead of
 * silently opening in the site UI.
 *
 * Usage:
 *   node scripts/generate-site-routes.js                        # repo/ref from specs/SwiftarrStructs.json
 *   node scripts/generate-site-routes.js --repo=cohoe/swiftarr --ref=my-branch
 *   node scripts/generate-site-routes.js --swiftarr-dir=../swiftarr
 *   node scripts/generate-site-routes.js --check                # fail if the output is stale
 *
 * `--check` regenerates from the commit recorded in the existing file (unless --ref or --swiftarr-dir is given), so
 * it verifies the generator rather than reporting that a branch has moved.
 *
 * This is not a Swift parser. It understands how Swiftarr's site controllers register routes: a route builder bound
 * with `let x = getOpenRoutes(app, ...)` / `getGlobalRoutes` / `getPrivateRoutes` / `app.grouped(...)`, optionally
 * narrowed with `.grouped("segment")`, then `x.get(<segments>, use: handler)` or `x.on(.GET, <segments>, ...)`.
 * Segments are string literals or `somethingParam` identifiers. Anything else is reported as an error rather than
 * guessed at.
 */

const fs = require('fs');
const path = require('path');

const {DEFAULT_REPO, fetchText, loadSwiftSources, splitAtDepth, stripSwiftComments} = require('./lib/swiftarr-source');

const ROOT = path.join(__dirname, '..');
const STRUCTS_CONFIG_PATH = path.join(ROOT, 'specs', 'SwiftarrStructs.json');
const OUTPUT_PATH = path.join(ROOT, 'specs', 'SiteRoutes.generated.json');
const SITE_DIR = 'Sources/swiftarr/Site';
const USER_AGENT = 'tricordarr-generate-site-routes';
/** Serves static assets (css, js, fonts, .well-known), not pages. */
const EXCLUDED_FILES = new Set(['SiteFileController.swift']);

/**
 * Parse command line flags into an options object.
 */
function parseArgs(argv) {
  const opts = {check: false};
  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/generate-site-routes.js [--repo=owner/name] [--ref=sha|branch|tag] [--swiftarr-dir=path] [--check]',
      );
      process.exit(0);
    } else if (arg === '--check') {
      opts.check = true;
    } else if (arg.startsWith('--repo=')) {
      opts.repo = arg.slice('--repo='.length);
    } else if (arg.startsWith('--ref=')) {
      opts.ref = arg.slice('--ref='.length);
    } else if (arg.startsWith('--swiftarr-dir=')) {
      opts.swiftarrDir = path.resolve(arg.slice('--swiftarr-dir='.length).replace(/^~(?=\/)/, process.env.HOME));
    } else {
      console.error(`Unknown argument: ${arg}`);
      process.exit(1);
    }
  }
  return opts;
}

/**
 * The index of the `)` matching the `(` at `openIndex`, skipping string literals. -1 when unbalanced.
 */
function matchParen(src, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < src.length; i++) {
    const c = src[i];
    if (c === '"') {
      i += 1;
      while (i < src.length && src[i] !== '"') {
        i += src[i] === '\\' ? 2 : 1;
      }
      continue;
    }
    if (c === '(') {
      depth += 1;
    } else if (c === ')') {
      depth -= 1;
      if (depth === 0) {
        return i;
      }
    }
  }
  return -1;
}

/**
 * Split call arguments on top-level commas.
 */
function splitArgs(argsSrc) {
  const args = [];
  let rest = argsSrc;
  for (;;) {
    const split = splitAtDepth(rest, ',');
    if (!split) {
      break;
    }
    args.push(split[0].trim());
    rest = split[1];
  }
  if (rest.trim()) {
    args.push(rest.trim());
  }
  return args;
}

/**
 * A path segment for one route argument: a string literal, a `:param` literal, or a `somethingParam` identifier.
 * Returns undefined for an argument that isn't a segment at all, such as `use: handler`.
 */
function segmentOf(arg) {
  const literal = arg.match(/^"([^"]*)"$/);
  if (literal) {
    return literal[1];
  }
  const ident = arg.match(/^(\w+)Param$/);
  if (ident) {
    return `:${ident[1]}`;
  }
  return undefined;
}

/**
 * Path segments contributed by a builder call: `getXRoutes(app, ..., path: "a", "b")` or `.grouped("a")`.
 */
function builderSegments(callName, args) {
  if (callName === 'grouped') {
    // Only string literals are path segments. Middleware, and the array of them, are not.
    return args.map(segmentOf).filter(s => s !== undefined);
  }
  const pathIndex = args.findIndex(a => a.startsWith('path:'));
  if (pathIndex === -1) {
    return [];
  }
  return [args[pathIndex].slice('path:'.length).trim(), ...args.slice(pathIndex + 1)]
    .map(segmentOf)
    .filter(s => s !== undefined);
}

/**
 * Find the route builders bound with `let name = ...` and the path prefix each adds.
 */
function findBuilders(src) {
  const builders = {app: []};
  const letRe = /\blet\s+(\w+)\s*=\s*(getOpenRoutes|getGlobalRoutes|getPrivateRoutes|app\.grouped)\(/g;
  let m;
  while ((m = letRe.exec(src))) {
    const [, name, fn] = m;
    const open = m.index + m[0].length - 1;
    const close = matchParen(src, open);
    if (close === -1) {
      throw new Error(`Unbalanced parentheses after "${m[0]}"`);
    }
    const args = splitArgs(src.slice(open + 1, close));
    let segments = fn === 'app.grouped' ? builderSegments('grouped', args) : builderSegments(fn, args);
    // `.grouped("segment")` and `.grouped(Middleware())` calls chained on the same expression.
    let cursor = close + 1;
    for (;;) {
      const chained = src.slice(cursor).match(/^\s*\.grouped\(/);
      if (!chained) {
        break;
      }
      const chainOpen = cursor + chained[0].length - 1;
      const chainClose = matchParen(src, chainOpen);
      segments = segments.concat(builderSegments('grouped', splitArgs(src.slice(chainOpen + 1, chainClose))));
      cursor = chainClose + 1;
    }
    builders[name] = segments;
  }
  return builders;
}

/**
 * The GET routes registered in one controller's source, as `{path, line}`.
 */
function findRoutes(src, fileName) {
  const builders = findBuilders(src);
  const routes = [];
  const errors = [];
  const registerRe = /\b(\w+)\.(get|on)\(/g;
  let m;
  while ((m = registerRe.exec(src))) {
    const [, builder, method] = m;
    if (!(builder in builders)) {
      continue;
    }
    const open = m.index + m[0].length - 1;
    const close = matchParen(src, open);
    const args = splitArgs(src.slice(open + 1, close));
    const line = src.slice(0, m.index).split('\n').length;
    if (method === 'on') {
      if (args[0] !== '.GET') {
        continue;
      }
      args.shift();
    }
    const segments = [];
    for (const arg of args) {
      // The first labelled argument (`use:`, `body:`, `shouldUpgrade:`) ends the path.
      if (/^\w+:/.test(arg)) {
        break;
      }
      const segment = segmentOf(arg);
      if (segment === undefined) {
        errors.push(`${fileName}:${line}: unrecognised route segment "${arg}"`);
        continue;
      }
      if (segment !== '') {
        segments.push(segment);
      }
    }
    routes.push({path: `/${[...builders[builder], ...segments].join('/')}`, file: fileName, line});
  }
  return {routes, errors};
}

/**
 * The Swift files in Swiftarr's Site directory, from a local checkout or the GitHub contents API.
 */
async function listSiteFiles({repo, ref, swiftarrDir}) {
  if (swiftarrDir) {
    return fs
      .readdirSync(path.join(swiftarrDir, SITE_DIR))
      .filter(f => f.endsWith('.swift'))
      .sort();
  }
  const listing = JSON.parse(
    await fetchText(
      `https://api.github.com/repos/${repo}/contents/${SITE_DIR}?ref=${encodeURIComponent(ref)}`,
      USER_AGENT,
    ),
  );
  return listing
    .filter(entry => entry.type === 'file' && entry.name.endsWith('.swift'))
    .map(entry => entry.name)
    .sort();
}

/** The source recorded in the existing output, if any. */
function readRecordedSource() {
  if (!fs.existsSync(OUTPUT_PATH)) {
    return null;
  }
  return JSON.parse(fs.readFileSync(OUTPUT_PATH, 'utf8')).source || null;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const structsConfig = JSON.parse(fs.readFileSync(STRUCTS_CONFIG_PATH, 'utf8'));

  let repo = opts.repo || structsConfig.source.repo || DEFAULT_REPO;
  let ref = opts.ref || structsConfig.source.ref;
  let fetchRef = ref;
  if (opts.check && !opts.ref && !opts.swiftarrDir) {
    const recorded = readRecordedSource();
    if (recorded) {
      repo = opts.repo || recorded.repo;
      ref = recorded.ref;
      fetchRef = recorded.sha;
    }
  }

  const fileNames = (await listSiteFiles({repo, ref: fetchRef, swiftarrDir: opts.swiftarrDir})).filter(
    f => !EXCLUDED_FILES.has(f),
  );
  const {sources, sha} = await loadSwiftSources({
    repo,
    ref: fetchRef,
    swiftarrDir: opts.swiftarrDir,
    filePaths: fileNames.map(f => `${SITE_DIR}/${f}`),
    userAgent: USER_AGENT,
  });
  if (!sha && !opts.swiftarrDir) {
    throw new Error(`Could not resolve ${repo}@${fetchRef} to a commit`);
  }

  const routes = [];
  const errors = [];
  for (const {filePath, text} of sources) {
    const found = findRoutes(stripSwiftComments(text), path.basename(filePath));
    routes.push(...found.routes);
    errors.push(...found.errors);
  }
  if (errors.length) {
    console.error(`Cannot read every route:\n${errors.map(e => `  - ${e}`).join('\n')}`);
    process.exit(1);
  }
  if (routes.length === 0) {
    throw new Error('Found no routes; the Swiftarr source layout has probably changed.');
  }

  // One entry per path; line numbers are left out because they churn with unrelated edits.
  const byPath = new Map();
  for (const route of routes) {
    if (!byPath.has(route.path)) {
      byPath.set(route.path, {path: route.path, file: route.file});
    }
  }
  const output = {
    $comment:
      '@generated by scripts/generate-site-routes.js. DO NOT EDIT BY HAND. Run `npm run codegen:site-routes` to refresh.',
    source: opts.swiftarrDir ? {repo: `local@${path.basename(opts.swiftarrDir)}`, ref: 'local', sha} : {repo, ref, sha},
    routes: [...byPath.values()].sort((a, b) => a.path.localeCompare(b.path)),
  };
  const text = `${JSON.stringify(output, null, 2)}\n`;

  if (opts.check) {
    if (!fs.existsSync(OUTPUT_PATH) || fs.readFileSync(OUTPUT_PATH, 'utf8') !== text) {
      console.error('specs/SiteRoutes.generated.json is stale. Run `npm run codegen:site-routes`.');
      process.exit(1);
    }
    console.log('Site routes are up to date.');
    return;
  }
  fs.writeFileSync(OUTPUT_PATH, text);
  console.log(
    `Wrote ${path.relative(ROOT, OUTPUT_PATH)} (${output.routes.length} routes) from ${repo}@${ref} (${sha})`,
  );
}

if (require.main === module) {
  main().catch(err => {
    console.error(err instanceof Error ? err.stack || err.message : err);
    process.exit(1);
  });
}

module.exports = {findBuilders, findRoutes, matchParen, splitArgs};
