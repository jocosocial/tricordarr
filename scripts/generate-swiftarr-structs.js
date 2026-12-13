#!/usr/bin/env node
/**
 * Generates TypeScript interfaces and zod schemas for Swiftarr's API structs from the Swift DTO
 * source, as configured in specs/SwiftarrStructs.json. The generated files are checked in and are
 * re-exported by the hand-written modules in src/Structs.
 *
 * Usage:
 *   node scripts/generate-swiftarr-structs.js                       # repo/ref from the config
 *   node scripts/generate-swiftarr-structs.js --repo=cohoe/swiftarr --ref=my-branch
 *   node scripts/generate-swiftarr-structs.js --swiftarr-dir=../swiftarr
 *   node scripts/generate-swiftarr-structs.js --check               # fail if the output is stale
 *
 * `--ref` takes a commit SHA, branch or tag. `--check` regenerates from the commit recorded in the
 * existing generated files (unless --ref or --swiftarr-dir is given) and exits non-zero when the
 * committed files differ.
 */

const fs = require('fs');
const path = require('path');

const prettier = require('prettier');

const {
  SWIFT_TO_TS_PRIMITIVES,
  loadSwiftSources,
  parseSwiftSource,
  splitAtDepth,
  unwrapOptionals,
} = require('./lib/swiftarr-source');

const ROOT = path.join(__dirname, '..');
const CONFIG_PATH = path.join(ROOT, 'specs', 'SwiftarrStructs.json');
const USER_AGENT = 'tricordarr-generate-swiftarr-structs';
const SOURCE_LINE_RE = /^\/\/ Source: (\S+)@(\S+) \((\w+)\)$/m;

const ZOD_PRIMITIVES = {
  string: 'z.string()',
  number: 'z.number()',
  boolean: 'z.boolean()',
};

/**
 * Parse command line flags into an options object.
 */
function parseArgs(argv) {
  const opts = {check: false};
  for (const arg of argv) {
    if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/generate-swiftarr-structs.js [--repo=owner/name] [--ref=sha|branch|tag] [--swiftarr-dir=path] [--check]',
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
 * Turn doc comment lines into a JSDoc block at the given indent, or '' when there are none.
 */
function jsDoc(lines, indent = '') {
  const cleaned = (lines || []).map(l => l.replace(/\*\//g, '*\\/'));
  while (cleaned.length && !cleaned[0].trim()) {
    cleaned.shift();
  }
  while (cleaned.length && !cleaned[cleaned.length - 1].trim()) {
    cleaned.pop();
  }
  if (!cleaned.length) {
    return '';
  }
  if (cleaned.length === 1) {
    return `${indent}/** ${cleaned[0]} */\n`;
  }
  return `${indent}/**\n${cleaned.map(l => `${indent} *${l ? ` ${l}` : ''}`).join('\n')}\n${indent} */\n`;
}

/**
 * Wrap a TS type in parens when it needs them before `[]`.
 */
function arrayOf(tsType) {
  return /[\s|&]/.test(tsType) ? `Array<${tsType}>` : `${tsType}[]`;
}

/**
 * The schema variable name for a generic type parameter.
 */
function paramSchemaName(param) {
  return `${param.charAt(0).toLowerCase()}${param.slice(1)}Schema`;
}

/**
 * Builds the TS and zod text for every struct in every configured output.
 *
 * An output with `"query": true` holds URL query DTOs. Their values are typed (number, boolean,
 * enum), not the strings a URL carries, and a `Date` is a number of seconds since 1970.
 */
class Generator {
  constructor(config, parsedByPath, enumSwift) {
    this.config = config;
    this.rename = config.rename || {};
    this.enums = config.enums || {};
    this.overrides = config.overrides || {};
    this.localFields = config.localFields || {};
    this.exclude = new Set(config.exclude || []);
    this.enumSwift = enumSwift;
    this.errors = [];

    // Which output owns each struct, keyed by Swift name.
    this.owner = {};
    this.outputs = config.outputs.map(output => {
      const structs = [];
      for (const spec of output.swift) {
        const types = parsedByPath[spec.path];
        const include = spec.include ? new Set(spec.include) : null;
        const ordered = Object.values(types).sort((a, b) => a.order - b.order);
        for (const t of ordered) {
          if (t.kind !== 'struct' || this.exclude.has(t.name) || (include && !include.has(t.name))) {
            continue;
          }
          if (this.owner[t.name]) {
            this.errors.push(`${t.name} is defined in both ${this.owner[t.name]} and ${output.ts}`);
            continue;
          }
          this.owner[t.name] = output.ts;
          structs.push({...t, swiftFile: spec.path});
        }
      }
      return {...output, structs};
    });
  }

  /** The TS name for a Swift type name. */
  tsName(swiftName) {
    return this.rename[swiftName] || swiftName;
  }

  /**
   * Translate a (non-optional) Swift type expression. Returns `{ts, zod, lazy}`, where `lazy` means
   * the zod expression references another struct schema and must sit in a getter. Records imports
   * on `ctx`.
   */
  translate(swiftType, ctx) {
    const {core, optional} = unwrapOptionals(swiftType);
    if (optional) {
      // An optional nested inside a collection, e.g. `[String?]`. Swift encodes nil there as null.
      const inner = this.translate(core, ctx);
      return {ts: `${inner.ts} | null`, zod: `${inner.zod}.nullable()`, lazy: inner.lazy};
    }
    if (core.startsWith('[') && core.endsWith(']')) {
      const body = core.slice(1, -1);
      const dict = splitAtDepth(body, ':');
      if (dict) {
        const keySwift = dict[0].trim();
        const value = this.translate(dict[1].trim(), ctx);
        if (this.enums[keySwift]) {
          const key = this.translate(keySwift, ctx);
          return {
            ts: `Partial<Record<${key.ts}, ${value.ts}>>`,
            zod: `z.partialRecord(${key.zod}, ${value.zod})`,
            lazy: value.lazy,
          };
        }
        if (keySwift !== 'String' && keySwift !== 'UUID') {
          throw new Error(`unsupported dictionary key type ${keySwift}`);
        }
        return {ts: `Record<string, ${value.ts}>`, zod: `z.record(z.string(), ${value.zod})`, lazy: value.lazy};
      }
      const inner = this.translate(body, ctx);
      return {ts: arrayOf(inner.ts), zod: `z.array(${inner.zod})`, lazy: inner.lazy};
    }
    const generic = core.match(/^([\w.]+)\s*<(.+)>$/);
    if (generic) {
      const base = generic[1].split('.').pop();
      if (!this.owner[base]) {
        throw new Error(`unknown generic type ${core}`);
      }
      const args = generic[2].split(',').map(a => this.translate(a.trim(), ctx));
      this.noteStructImport(base, ctx);
      return {
        ts: `${this.tsName(base)}<${args.map(a => a.ts).join(', ')}>`,
        zod: `${this.tsName(base)}Schema(${args.map(a => a.zod).join(', ')})`,
        lazy: true,
      };
    }
    const name = core.split('.').pop();
    if (ctx.query && name === 'Date') {
      // Query DTOs take a `Date` as seconds since 1970 (fractions allowed), not an ISO8601 string.
      return {ts: 'number', zod: 'z.number()', lazy: false};
    }
    const primitive = SWIFT_TO_TS_PRIMITIVES[name];
    if (primitive) {
      return {ts: primitive, zod: ZOD_PRIMITIVES[primitive], lazy: false};
    }
    if (ctx.generics.includes(name)) {
      return {ts: name, zod: paramSchemaName(name), lazy: false};
    }
    if (this.enums[name]) {
      const tsEnum = this.enums[name].name || name;
      ctx.imports.add(`${this.enums[name].import}|${tsEnum}`);
      // `fallback` mirrors a Swift enum whose decoder maps unrecognized values to a catch-all case.
      const fallback = this.enums[name].fallback ? `.catch(${tsEnum}.${this.enums[name].fallback})` : '';
      return {ts: tsEnum, zod: `z.enum(${tsEnum})${fallback}`, lazy: false};
    }
    if (this.owner[name]) {
      this.noteStructImport(name, ctx);
      return {ts: this.tsName(name), zod: `${this.tsName(name)}Schema`, lazy: true};
    }
    throw new Error(`unknown type ${core}`);
  }

  /**
   * Record an import of a struct and its schema when it lives in another output file. The interface
   * is only used as a type here, so it is a `type` import, matching the repo's lint rule.
   */
  noteStructImport(swiftName, ctx) {
    const ownerFile = this.owner[swiftName];
    if (ownerFile === ctx.file) {
      return;
    }
    const mod = `#${ownerFile.replace(/\.ts$/, '')}`;
    ctx.imports.add(`${mod}|type ${this.tsName(swiftName)}`);
    ctx.imports.add(`${mod}|${this.tsName(swiftName)}Schema`);
  }

  /** Render one field as `{iface, schema}` text. */
  renderField(struct, field, ctx) {
    const key = `${struct.name}.${field.name}`;
    const override = this.overrides[key];
    const {core, optional} = unwrapOptionals(field.swiftType);
    let ts;
    let zod;
    let lazy = false;
    // A query DTO key can always be left out of the URL, and a defaulted property (`= []`) is
    // absent-able too, so both are optional on the wire.
    let isOptional = optional || (!!ctx.query && !!field.hasDefault);
    let doc = field.doc;
    if (override) {
      ts = override.ts;
      zod = override.zod;
      if (override.optional !== undefined) {
        isOptional = override.optional;
      }
      if (override.doc) {
        doc = [...(doc || []), ...(doc && doc.length ? [''] : []), override.doc];
      }
    } else {
      const explicitNull = core.match(/^ExplicitNull\s*<(.+)>$/);
      try {
        if (explicitNull) {
          const inner = this.translate(explicitNull[1].trim(), ctx);
          ts = `${inner.ts} | null`;
          zod = `${inner.zod}.nullable()`;
          lazy = inner.lazy;
          isOptional = true;
        } else {
          const t = this.translate(core, ctx);
          ts = t.ts;
          zod = t.zod;
          lazy = t.lazy;
        }
      } catch (e) {
        this.errors.push(`${key} (${field.swiftType}): ${e.message}`);
        ts = 'unknown';
        zod = 'z.unknown()';
      }
    }
    if (isOptional) {
      zod = `${zod}.optional()`;
    }
    const iface = `${jsDoc(doc, '  ')}  ${field.name}${isOptional ? '?' : ''}: ${ts};\n`;
    const schema = lazy ? `  get ${field.name}() {\n    return ${zod};\n  },\n` : `  ${field.name}: ${zod},\n`;
    return {iface, schema};
  }

  /** Render the interface and schema for one struct. */
  renderStruct(struct, ctx) {
    ctx.generics = struct.generics || [];
    const name = this.tsName(struct.name);
    const fields = struct.fields.map(f => this.renderField(struct, f, ctx));
    const locals = Object.entries(this.localFields[struct.name] || {}).map(([fieldName, spec]) => {
      const doc = [
        spec.doc,
        '',
        'Tricordarr-only: not in Swiftarr. Declared in specs/SwiftarrStructs.json `localFields`.',
      ];
      return {
        iface: `${jsDoc(doc, '  ')}  ${fieldName}${spec.optional ? '?' : ''}: ${spec.ts};\n`,
        schema: `  ${fieldName}: ${spec.zod}${spec.optional ? '.optional()' : ''},\n`,
      };
    });
    const all = [...fields, ...locals];
    const typeParams = ctx.generics.length ? `<${ctx.generics.join(', ')}>` : '';
    const doc = struct.doc && struct.doc.length ? struct.doc : [`Swiftarr \`${struct.path}\`.`];
    let out = `${jsDoc(doc)}export interface ${name}${typeParams} {\n${all.map(f => f.iface).join('')}}\n\n`;
    const shape = `z.looseObject({\n${all.map(f => f.schema).join('')}})`;
    if (ctx.generics.length) {
      const params = ctx.generics.map(p => `${paramSchemaName(p)}: z.ZodType<${p}>`).join(', ');
      out += `/** Schema factory for \`${name}\`, given a schema for each type parameter. */\n`;
      out += `export const ${name}Schema = ${typeParams}(${params}): z.ZodType<${name}${typeParams}> =>\n  ${shape};\n\n`;
    } else {
      out += `/** Schema for \`${name}\`. */\n`;
      out += `export const ${name}Schema: z.ZodType<${name}> = ${shape};\n\n`;
    }
    ctx.generics = [];
    return out;
  }

  /** Render a whole output file (unformatted). */
  renderOutput(output, header) {
    const ctx = {file: output.ts, imports: new Set(), generics: [], query: !!output.query};
    const body = output.structs.map(s => this.renderStruct(s, ctx)).join('');
    const byModule = {};
    for (const entry of ctx.imports) {
      const [mod, name] = entry.split('|');
      (byModule[mod] = byModule[mod] || new Set()).add(name);
    }
    // Sorted by name ignoring the `type` marker, as lint:fix leaves them.
    const bare = name => name.replace(/^type /, '');
    const importLines = Object.keys(byModule)
      .sort()
      .map(mod => {
        const names = [...byModule[mod]].sort((a, b) => (bare(a) < bare(b) ? -1 : bare(a) > bare(b) ? 1 : 0));
        return `import {${names.join(', ')}} from '${mod}';`;
      });
    const swiftPaths = output.swift.map(s => s.path).join(', ');
    return [header, `// Swift: ${swiftPaths}`, '', "import {z} from 'zod';", '', ...importLines, '', body].join('\n');
  }

  /**
   * Compare each mapped TS enum against its Swift definition and return warnings for upstream
   * cases the TS enum lacks.
   */
  enumWarnings() {
    const warnings = [];
    for (const [swiftName, spec] of Object.entries(this.enums)) {
      const swiftEnum = this.enumSwift[swiftName];
      if (!swiftEnum) {
        warnings.push(`${swiftName}: not found in ${spec.swift}`);
        continue;
      }
      const tsFile = path.join(ROOT, `${spec.import.replace(/^#src\//, 'src/')}.ts`);
      const tsName = spec.name || swiftName;
      const text = fs.existsSync(tsFile) ? fs.readFileSync(tsFile, 'utf8') : '';
      const m = text.match(new RegExp(`export enum ${tsName} \\{([\\s\\S]*?)\\n\\}`));
      if (!m) {
        warnings.push(`${swiftName}: no \`export enum ${tsName}\` in ${path.relative(ROOT, tsFile)}`);
        continue;
      }
      const tsRaw = new Set([...m[1].matchAll(/^\s*\w+\s*=\s*'([^']*)'/gm)].map(x => x[1]));
      for (const c of swiftEnum.cases) {
        if (!tsRaw.has(c.raw)) {
          warnings.push(`${swiftName}.${c.name}: upstream case '${c.raw}' missing from ${tsName}`);
        }
      }
    }
    return warnings;
  }
}

/** Read the `Source:` line from an existing generated file, if any. */
function readRecordedSource(config) {
  const first = path.join(ROOT, config.outputs[0].ts);
  if (!fs.existsSync(first)) {
    return null;
  }
  const m = fs.readFileSync(first, 'utf8').match(SOURCE_LINE_RE);
  return m ? {repo: m[1], ref: m[2], sha: m[3]} : null;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const config = JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'));

  let repo = opts.repo || config.source.repo;
  let ref = opts.ref || config.source.ref;
  let fetchRef = ref;
  if (opts.check && !opts.ref && !opts.swiftarrDir) {
    // Check against the commit the committed files were generated from, so `--check` verifies the
    // generator and config rather than reporting that a branch has moved.
    const recorded = readRecordedSource(config);
    if (recorded) {
      repo = opts.repo || recorded.repo;
      ref = recorded.ref;
      fetchRef = recorded.sha;
    }
  }

  const structPaths = config.outputs.flatMap(o => o.swift.map(s => s.path));
  const enumPaths = Object.values(config.enums || {}).map(e => e.swift);
  const filePaths = [...new Set([...structPaths, ...enumPaths])];
  const {sources, sha} = await loadSwiftSources({
    repo,
    ref: fetchRef,
    swiftarrDir: opts.swiftarrDir,
    filePaths,
    userAgent: USER_AGENT,
  });
  if (!sha && !opts.swiftarrDir) {
    throw new Error(`Could not resolve ${repo}@${fetchRef} to a commit`);
  }

  const parsedByPath = {};
  const enumSwift = {};
  for (const {filePath, text} of sources) {
    parsedByPath[filePath] = parseSwiftSource(text);
    for (const t of Object.values(parsedByPath[filePath])) {
      if (t.kind === 'enum' && !enumSwift[t.name]) {
        enumSwift[t.name] = t;
      }
    }
  }

  const sourceLine = opts.swiftarrDir
    ? `// Source: local@${path.basename(opts.swiftarrDir)} (${sha || 'unknown'})`
    : `// Source: ${repo}@${ref} (${sha})`;
  const header = [
    '// @generated by scripts/generate-swiftarr-structs.js. DO NOT EDIT BY HAND.',
    '// Change specs/SwiftarrStructs.json or the Swiftarr source, then run `npm run codegen:structs`.',
    sourceLine,
  ].join('\n');

  const gen = new Generator(config, parsedByPath, enumSwift);
  const rendered = [];
  for (const output of gen.outputs) {
    const file = path.join(ROOT, output.ts);
    const prettierConfig = (await prettier.resolveConfig(file)) || {};
    const text = await prettier.format(gen.renderOutput(output, header), {...prettierConfig, filepath: file});
    rendered.push({file, text, count: output.structs.length});
  }

  if (gen.errors.length) {
    console.error(`Cannot generate structs:\n${gen.errors.map(e => `  - ${e}`).join('\n')}`);
    console.error('Add an override or exclude in specs/SwiftarrStructs.json.');
    process.exit(1);
  }

  for (const w of gen.enumWarnings()) {
    console.warn(`warning: ${w}`);
  }

  if (opts.check) {
    const stale = rendered.filter(r => !fs.existsSync(r.file) || fs.readFileSync(r.file, 'utf8') !== r.text);
    if (stale.length) {
      console.error(
        `Generated structs are stale:\n${stale.map(r => `  - ${path.relative(ROOT, r.file)}`).join('\n')}\nRun \`npm run codegen:structs\`.`,
      );
      process.exit(1);
    }
    console.log('Generated structs are up to date.');
    return;
  }

  for (const r of rendered) {
    fs.writeFileSync(r.file, r.text);
    console.log(`Wrote ${path.relative(ROOT, r.file)} (${r.count} structs)`);
  }
  console.log(sourceLine.replace('// ', ''));
}

if (require.main === module) {
  main().catch(err => {
    console.error(err instanceof Error ? err.stack || err.message : err);
    process.exit(1);
  });
}

module.exports = {Generator, CONFIG_PATH};
