/**
 * Shared helpers for reading Swiftarr's Swift DTO source: fetching it from GitHub (or a local
 * checkout), and a small line-oriented parser for the `struct`/`enum` declarations in it.
 *
 * Used by scripts/compare-swiftarr-structs.js (drift report) and
 * scripts/generate-swiftarr-structs.js (codegen). This is not a Swift parser; it understands the
 * subset of Swift that Swiftarr's DTO files use (stored properties, enum cases, nesting, `///` docs).
 */

const fs = require('fs');
const path = require('path');

const DEFAULT_REPO = 'jocosocial/swiftarr';

const SWIFT_TO_TS_PRIMITIVES = {
  UUID: 'string',
  Date: 'string',
  Data: 'string',
  URL: 'string',
  String: 'string',
  Bool: 'boolean',
  Int: 'number',
  UInt: 'number',
  Int8: 'number',
  Int16: 'number',
  Int32: 'number',
  Int64: 'number',
  UInt8: 'number',
  UInt16: 'number',
  UInt32: 'number',
  UInt64: 'number',
  Double: 'number',
  Float: 'number',
  HTTPResponseStatus: 'number',
};

/**
 * Upstream type names we deliberately spell differently in TypeScript, mapped to our name.
 *   - `Record`: swiftarr nests the TimeZoneChangeData row type as `Record`, which is a TypeScript
 *     builtin utility type. Declaring `interface Record` would shadow it and break every
 *     `Record<K, V>` in the file, so we keep the name `TimeZoneChangeRecord`.
 */
const SWIFT_TO_TS_TYPE_ALIASES = {
  Record: 'TimeZoneChangeRecord',
};

/**
 * Build the raw.githubusercontent.com URL for a file in a repo at a ref.
 */
function rawUrl(repo, ref, filePath) {
  return `https://raw.githubusercontent.com/${repo}/${ref}/${filePath}`;
}

/**
 * GET a URL as text, throwing on a non-2xx response.
 */
async function fetchText(url, userAgent = 'tricordarr-swiftarr-source') {
  const res = await fetch(url, {headers: {'User-Agent': userAgent}});
  if (!res.ok) {
    throw new Error(`GET ${url} → ${res.status} ${res.statusText}`);
  }
  return res.text();
}

/**
 * Resolve a SHA, branch or tag to a full commit SHA through the GitHub API. Returns null if the
 * lookup fails (rate limiting, offline), since the SHA is informational.
 */
async function fetchCommitSha(repo, ref, userAgent = 'tricordarr-swiftarr-source') {
  const url = `https://api.github.com/repos/${repo}/commits/${encodeURIComponent(ref)}`;
  try {
    const res = await fetch(url, {
      headers: {'User-Agent': userAgent, Accept: 'application/vnd.github+json'},
    });
    if (!res.ok) {
      return null;
    }
    const body = await res.json();
    return body.sha || null;
  } catch {
    return null;
  }
}

/**
 * Resolve the HEAD commit SHA of a local git checkout without shelling out. Returns null if the
 * directory isn't a plain git checkout.
 */
function localCommitSha(dir) {
  try {
    const gitDir = path.join(dir, '.git');
    const head = fs.readFileSync(path.join(gitDir, 'HEAD'), 'utf8').trim();
    if (!head.startsWith('ref: ')) {
      return head;
    }
    const refName = head.slice(5);
    const loose = path.join(gitDir, refName);
    if (fs.existsSync(loose)) {
      return fs.readFileSync(loose, 'utf8').trim();
    }
    const packed = fs.readFileSync(path.join(gitDir, 'packed-refs'), 'utf8');
    const line = packed.split('\n').find(l => l.endsWith(` ${refName}`));
    return line ? line.split(' ')[0] : null;
  } catch {
    return null;
  }
}

/**
 * Load Swift source files either from a local checkout (`swiftarrDir`) or from GitHub at
 * `repo`@`ref`. Returns `{sources: [{filePath, text}], sha}`.
 */
async function loadSwiftSources({repo = DEFAULT_REPO, ref = 'master', swiftarrDir, filePaths, userAgent}) {
  if (swiftarrDir) {
    const sources = filePaths.map(filePath => ({
      filePath,
      text: fs.readFileSync(path.join(swiftarrDir, filePath), 'utf8'),
    }));
    return {sources, sha: localCommitSha(swiftarrDir)};
  }
  const sha = await fetchCommitSha(repo, ref, userAgent);
  // Fetch at the resolved SHA when we have one, so every file comes from the same commit even if
  // a branch moves mid-run.
  const fetchRef = sha || ref;
  const sources = await Promise.all(
    filePaths.map(async filePath => ({
      filePath,
      text: await fetchText(rawUrl(repo, fetchRef, filePath), userAgent),
    })),
  );
  return {sources, sha};
}

/**
 * Remove `//` and `/* *\/` comments, keeping string literals intact. Newlines inside block
 * comments are kept, so line numbers in the result match the input.
 */
function stripSwiftComments(src) {
  let out = '';
  let i = 0;
  while (i < src.length) {
    const c = src[i];
    const n = src[i + 1];
    if (c === '"') {
      const start = i;
      i += 1;
      while (i < src.length) {
        if (src[i] === '\\') {
          i += 2;
          continue;
        }
        if (src[i] === '"') {
          i += 1;
          break;
        }
        i += 1;
      }
      out += src.slice(start, i);
      continue;
    }
    if (c === '/' && n === '/') {
      while (i < src.length && src[i] !== '\n') {
        i += 1;
      }
      continue;
    }
    if (c === '/' && n === '*') {
      i += 2;
      while (i < src.length && !(src[i] === '*' && src[i + 1] === '/')) {
        if (src[i] === '\n') {
          out += '\n';
        }
        i += 1;
      }
      i += 2;
      continue;
    }
    out += c;
    i += 1;
  }
  return out;
}

/**
 * Index of the `}` matching the `{` at `openIndex`, or -1.
 */
function matchBrace(src, openIndex) {
  let depth = 0;
  for (let i = openIndex; i < src.length; i++) {
    const c = src[i];
    if (c === '"') {
      i += 1;
      while (i < src.length) {
        if (src[i] === '\\') {
          i += 2;
          continue;
        }
        if (src[i] === '"') {
          break;
        }
        i += 1;
      }
      continue;
    }
    if (c === '{') {
      depth += 1;
    } else if (c === '}') {
      depth -= 1;
      if (depth === 0) {
        return i;
      }
    }
  }
  return -1;
}

/**
 * Count occurrences of `ch` in a line, ignoring string literals.
 */
function countChar(line, ch) {
  let n = 0;
  let inString = false;
  for (let i = 0; i < line.length; i++) {
    const c = line[i];
    if (inString) {
      if (c === '\\') {
        i += 1;
        continue;
      }
      if (c === '"') {
        inString = false;
      }
      continue;
    }
    if (c === '"') {
      inString = true;
      continue;
    }
    if (c === ch) {
      n += 1;
    }
  }
  return n;
}

/**
 * Split `src` at the first `sep` that isn't nested in brackets, parens or angle brackets.
 */
function splitAtDepth(src, sep) {
  let depth = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '[' || c === '(' || c === '<') {
      depth += 1;
    } else if (c === ']' || c === ')' || c === '>') {
      depth -= 1;
    } else if (c === sep && depth === 0) {
      return [src.slice(0, i), src.slice(i + 1)];
    }
  }
  return null;
}

/**
 * Drop a `= default` from a property's type text.
 */
function stripDefaultValue(typeSrc) {
  const split = splitAtDepth(typeSrc, '=');
  return split ? split[0].trim() : typeSrc.trim();
}

/**
 * Parse a stored property declaration line into `{name, swiftType, hasDefault}`, or null for anything else
 * (static/lazy/computed properties, methods). A property wrapper (`@ShipTime var startTime: Date`) is
 * skipped over: the declared type is the wire type.
 */
function parsePropertyLine(trimmed) {
  if (/\bstatic\b/.test(trimmed) || /\blazy\b/.test(trimmed)) {
    return null;
  }
  const m = trimmed.match(
    /^(?:@\w+(?:\([^)]*\))?\s+)?(?:(?:public|private|internal|fileprivate|open|weak|unowned|override)\s+)*(?:var|let)\s+(\w+)\s*:\s*(.+)$/,
  );
  if (!m) {
    return null;
  }
  const typeSrc = stripDefaultValue(m[2]);
  if (typeSrc.includes('{')) {
    return null;
  }
  // `hasDefault`: the declaration gives the property an initial value (`= nil`, `= []`), so a
  // synthesized decoder treats its key as optional even when the type is not.
  return {name: m[1], swiftType: typeSrc, hasDefault: splitAtDepth(m[2], '=') !== null};
}

/**
 * Parse a `case a, b(Int), c = "raw"` line into case descriptors.
 */
function parseEnumCases(trimmed) {
  if (!trimmed.startsWith('case ')) {
    return [];
  }
  let rest = trimmed.slice(5).trim();
  rest = rest.replace(/\/\/.*$/, '').trim();
  const cases = [];
  let depth = 0;
  let current = '';
  for (let i = 0; i < rest.length; i++) {
    const c = rest[i];
    if (c === '(' || c === '[' || c === '<') {
      depth += 1;
      current += c;
    } else if (c === ')' || c === ']' || c === '>') {
      depth -= 1;
      current += c;
    } else if (c === ',' && depth === 0) {
      cases.push(current.trim());
      current = '';
    } else {
      current += c;
    }
  }
  if (current.trim()) {
    cases.push(current.trim());
  }
  return cases
    .map(part => {
      // Swift escapes reserved words as `private` / `public`; the case name is the identifier inside.
      const nameMatch = part.match(/^`?(\w+)`?/);
      if (!nameMatch) {
        return null;
      }
      const rawMatch = part.match(/[=]\s*"([^"]*)"/);
      const assocMatch = part.match(/^`?\w+`?\s*(\(.*\))/);
      return {
        name: nameMatch[1],
        raw: rawMatch ? rawMatch[1] : nameMatch[1],
        associated: assocMatch ? assocMatch[1] : undefined,
      };
    })
    .filter(Boolean);
}

/**
 * The protocols after the `:` in a declaration header, minus any `where` clause.
 */
function parseConformances(header) {
  const colon = header.indexOf(':');
  if (colon < 0) {
    return [];
  }
  let rest = header.slice(colon + 1);
  const whereAt = rest.search(/\bwhere\b/);
  if (whereAt >= 0) {
    rest = rest.slice(0, whereAt);
  }
  return rest
    .split(',')
    .map(s => s.trim())
    .filter(Boolean);
}

/**
 * True when a struct is serialized to/from JSON.
 */
function isDtoConformance(conformances) {
  return conformances.some(c => c === 'Content' || c === 'Codable');
}

/**
 * The contiguous `///` doc comment block ending on the line above `lineIndex` (0-based) in the
 * original source, as an array of lines without the `///` marker. Attributes like `@available`
 * between the comment and the declaration are skipped.
 */
function docCommentAbove(originalLines, lineIndex) {
  const doc = [];
  let i = lineIndex - 1;
  while (i >= 0 && /^\s*@\w+/.test(originalLines[i])) {
    i -= 1;
  }
  while (i >= 0) {
    const m = originalLines[i].match(/^\s*\/\/\/ ?(.*)$/);
    if (!m) {
      break;
    }
    doc.unshift(m[1].replace(/\s+$/, ''));
    i -= 1;
  }
  return doc;
}

/**
 * Line index (0-based) of character offset `index` in `src`.
 */
function lineOf(src, index) {
  let n = 0;
  for (let i = 0; i < index; i++) {
    if (src.charCodeAt(i) === 10) {
      n += 1;
    }
  }
  return n;
}

/**
 * Parse the stored properties and enum cases at the top level of a declaration body.
 * `bodyStartLine` is the line index of the body's first line in the original source.
 */
function parseSwiftBody(body, kind, originalLines, bodyStartLine) {
  const fields = [];
  const cases = [];
  let depth = 0;
  const lines = body.split('\n');
  for (let li = 0; li < lines.length; li++) {
    const line = lines[li];
    const opens = countChar(line, '{');
    const closes = countChar(line, '}');
    const trimmed = line.trim();
    const sourceLine = bodyStartLine + li;
    if (depth === 0 && trimmed) {
      if (kind === 'enum') {
        const parsedCases = parseEnumCases(trimmed);
        if (parsedCases.length) {
          const doc = originalLines ? docCommentAbove(originalLines, sourceLine) : [];
          for (const c of parsedCases) {
            cases.push({...c, doc});
          }
        }
      }
      if (kind === 'struct' || kind === 'enum') {
        const prop = parsePropertyLine(trimmed);
        if (prop) {
          prop.doc = originalLines ? docCommentAbove(originalLines, sourceLine) : [];
          fields.push(prop);
        }
      }
    }
    depth += opens - closes;
    if (depth < 0) {
      depth = 0;
    }
  }
  return {fields, cases};
}

/**
 * Parse every Codable struct and every enum in a Swift source file.
 *
 * Returns an object keyed by simple type name. Each entry has `kind` ('struct' | 'enum'), `name`,
 * `path` (dotted nesting path, e.g. `TimeZoneChangeData.Record`), `generics` (struct type
 * parameters), `doc` (lines), `fields` ([{name, swiftType, doc}]), `cases`
 * ([{name, raw, associated, doc}]), `conformances`, and `order` (position in the file).
 */
function parseSwiftSource(source) {
  const stripped = stripSwiftComments(source);
  const originalLines = source.split('\n');
  const declRe =
    /(?:^|\n)[ \t]*(?:(?:public|private|internal|fileprivate|open|final|indirect)\s+)*(struct|enum|extension)\s+([\w.]+)(<[^>{]*>)?/g;
  const decls = [];
  let match;
  while ((match = declRe.exec(stripped))) {
    const kind = match[1];
    const name = match[2];
    const after = match.index + match[0].length;
    const brace = stripped.indexOf('{', after);
    if (brace < 0) {
      continue;
    }
    const between = stripped.slice(after, brace);
    if (between.includes('}')) {
      continue;
    }
    const end = matchBrace(stripped, brace);
    if (end < 0) {
      continue;
    }
    const declStart = match.index + (match[0].startsWith('\n') ? 1 : 0);
    decls.push({
      kind,
      name,
      generics: match[3]
        ? match[3]
            .slice(1, -1)
            .split(',')
            .map(s => s.split(':')[0].trim())
        : [],
      header: between,
      brace,
      end,
      declLine: lineOf(stripped, declStart),
    });
  }

  // Nesting: the parent of a declaration is the innermost declaration whose braces contain it.
  for (const d of decls) {
    let parent = null;
    for (const p of decls) {
      if (p !== d && p.brace < d.brace && p.end > d.end && (!parent || p.brace > parent.brace)) {
        parent = p;
      }
    }
    d.parent = parent;
  }
  const pathOf = d => (d.parent ? `${pathOf(d.parent)}.${d.name}` : d.name);

  const types = {};
  let order = 0;
  for (const d of decls) {
    if (d.kind === 'extension') {
      continue;
    }
    const conformances = parseConformances(d.header);
    if (d.kind === 'struct' && !isDtoConformance(conformances)) {
      continue;
    }
    const body = stripped.slice(d.brace + 1, d.end);
    const bodyStartLine = lineOf(stripped, d.brace);
    const parsed = parseSwiftBody(body, d.kind, originalLines, bodyStartLine);
    types[d.name] = {
      kind: d.kind,
      name: d.name,
      path: pathOf(d),
      generics: d.generics,
      doc: docCommentAbove(originalLines, d.declLine),
      fields: parsed.fields,
      cases: parsed.cases,
      conformances,
      order: order++,
    };
  }
  return types;
}

/**
 * Copy every entry of `extra` into `target`.
 */
function mergeTypes(target, extra) {
  for (const [name, type] of Object.entries(extra)) {
    target[name] = type;
  }
  return target;
}

/**
 * Strip `?` / `Optional<>` from a Swift type, reporting whether it was optional.
 */
function unwrapOptionals(swiftType) {
  let s = swiftType.trim();
  let optional = false;
  while (s.endsWith('?')) {
    optional = true;
    s = s.slice(0, -1).trim();
  }
  const optMatch = s.match(/^Optional<(.+)>$/);
  if (optMatch) {
    optional = true;
    s = optMatch[1].trim();
  }
  return {core: s, optional};
}

/**
 * Translate a Swift type expression to a TypeScript type expression.
 */
function swiftToTs(swiftType) {
  const {core, optional} = unwrapOptionals(swiftType);
  const dict = (() => {
    if (!core.startsWith('[') || !core.endsWith(']')) {
      return null;
    }
    const inner = core.slice(1, -1);
    const split = splitAtDepth(inner, ':');
    if (!split) {
      return null;
    }
    return {key: split[0].trim(), value: split[1].trim()};
  })();
  if (dict) {
    const keyTs = swiftToTs(dict.key);
    const valTs = swiftToTs(dict.value);
    return {
      type: `Record<${keyTs.type}, ${valTs.type}>`,
      optional,
      original: swiftType,
    };
  }
  if (core.startsWith('[') && core.endsWith(']')) {
    const inner = swiftToTs(core.slice(1, -1));
    return {type: `${inner.type}[]`, optional, original: swiftType};
  }
  // `ExplicitNull<T>` is a Swift-side wrapper, not a wire type: absent key means "leave unchanged",
  // an explicit null means "unset", and a value means "set". That is exactly a TS `T | null` on an
  // optional key, so compare it as an optional T. See ExplicitNull in AdminControllerStructs.swift.
  const explicitNull = core.match(/^ExplicitNull\s*<(.+)>$/);
  if (explicitNull) {
    return {type: swiftToTs(explicitNull[1].trim()).type, optional: true, original: swiftType};
  }
  const generic = core.match(/^(\w+)\s*<(.+)>$/);
  if (generic) {
    const inner = generic[2].split(',').map(part => swiftToTs(part.trim()).type);
    return {type: `${generic[1]}<${inner.join(', ')}>`, optional, original: swiftType};
  }
  const mapped = SWIFT_TO_TS_PRIMITIVES[core] || SWIFT_TO_TS_TYPE_ALIASES[core];
  return {type: mapped || core, optional, original: swiftType};
}

module.exports = {
  DEFAULT_REPO,
  SWIFT_TO_TS_PRIMITIVES,
  SWIFT_TO_TS_TYPE_ALIASES,
  rawUrl,
  fetchText,
  fetchCommitSha,
  localCommitSha,
  loadSwiftSources,
  stripSwiftComments,
  matchBrace,
  countChar,
  splitAtDepth,
  parsePropertyLine,
  parseEnumCases,
  parseConformances,
  isDtoConformance,
  docCommentAbove,
  parseSwiftBody,
  parseSwiftSource,
  mergeTypes,
  unwrapOptionals,
  swiftToTs,
};
