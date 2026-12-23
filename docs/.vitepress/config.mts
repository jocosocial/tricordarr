import {cpSync, existsSync, readdirSync, readFileSync} from 'node:fs';
import {basename, dirname, join, relative} from 'node:path';
import {fileURLToPath} from 'node:url';
import {type DefaultTheme} from 'vitepress';
import {type Plugin} from 'vite';
import {withMermaid} from 'vitepress-plugin-mermaid';

const docsRoot = join(dirname(fileURLToPath(import.meta.url)), '..');

// Files and directories under docs/ that are not handbook content.
const IGNORED = new Set(['node_modules', 'dist', 'cache', 'index.md', 'package.json', 'package-lock.json']);

/** Recursively lists every Markdown source file under `dir`, relative to the docs root. */
function markdownPaths(dir: string): string[] {
  return readdirSync(dir, {withFileTypes: true}).flatMap(entry => {
    if (entry.name.startsWith('.') || IGNORED.has(entry.name)) {
      return [];
    }
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      return markdownPaths(full);
    }
    return entry.name.endsWith('.md') ? [relative(docsRoot, full)] : [];
  });
}

/** Maps `Foo/README.md` to `Foo/index.md`, so existing README-style links and URLs resolve. */
const rewrites = Object.fromEntries(
  markdownPaths(docsRoot)
    .filter(p => basename(p) === 'README.md')
    .map(p => [p, join(dirname(p), 'index.md')]),
);

/** Builds a sidebar tree straight from the directory layout, so no restructuring is needed yet. */
function sidebarItems(dir: string): DefaultTheme.SidebarItem[] {
  const entries = readdirSync(dir, {withFileTypes: true})
    .filter(e => !e.name.startsWith('.') && !IGNORED.has(e.name))
    .sort((a, b) => a.name.localeCompare(b.name));
  const items: DefaultTheme.SidebarItem[] = [];
  for (const entry of entries) {
    const full = join(dir, entry.name);
    const rel = relative(docsRoot, full);
    if (entry.isDirectory()) {
      const children = sidebarItems(full);
      if (children.length) {
        const readme = existsSync(join(full, 'README.md'));
        items.push({
          text: entry.name,
          ...(readme ? {link: `/${encodeURI(rel)}/`} : {}),
          collapsed: true,
          items: children.filter(c => !(readme && c.link === `/${encodeURI(rel)}/`)),
        });
      }
    } else if (entry.name.endsWith('.md') && entry.name !== 'README.md') {
      items.push({text: basename(entry.name, '.md'), link: `/${encodeURI(rel.replace(/\.md$/, ''))}`});
    }
  }
  return items;
}

/**
 * Publishes each source .md file untouched under /raw/<path>, so a page can link to its own Markdown.
 * Dev serves them from disk; a build copies them into the output.
 */
function rawMarkdown(): Plugin {
  return {
    name: 'handbook-raw-markdown',
    configureServer(server) {
      server.middlewares.use('/raw', (req, res, next) => {
        const rel = decodeURIComponent((req.url ?? '').split('?')[0]).replace(/^\/+/, '');
        const file = join(docsRoot, rel);
        if (!rel.endsWith('.md') || rel.includes('..') || rel.includes('node_modules') || !existsSync(file)) {
          return next();
        }
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end(readFileSync(file));
      });
    },
  };
}

// https://vitepress.dev/reference/site-config
export default withMermaid({
  title: 'Tricordarr Handbook',
  description: 'Documentation for Tricordarr, the JoCo Cruise mobile app.',
  // A user/org site (tricordarr.github.io) is served from the root. Set DOCS_BASE=/<repo>/ for a project site.
  base: process.env.DOCS_BASE ?? '/',
  srcExclude: ['**/node_modules/**', 'Device Farm/devices.example.json'],
  rewrites,
  // The docs are full of JSX such as {{x, y}}; escape the braces so Vue does not evaluate them as interpolation.
  // Done on the rendered HTML rather than with v-pre, which would also stop the mermaid component from mounting.
  markdown: {
    config: md => {
      const render = md.render.bind(md);
      md.render = (src, env) => render(src, env).replaceAll('{{', '&#123;&#123;');
    },
  },
  vite: {
    // Pre-bundle mermaid so its CommonJS-only dependency fastdom gets ESM interop. Left raw, the browser fails
    // with "does not provide an export named 'default'". The plugin's own include list predates mermaid 11.17.
    optimizeDeps: {include: ['mermaid', 'fastdom']},
    plugins: [rawMarkdown()],
  },
  // Copy the sources next to the built site for the "View raw Markdown" link (dev serves them via rawMarkdown()).
  buildEnd: siteConfig => {
    for (const rel of markdownPaths(docsRoot)) {
      cpSync(join(docsRoot, rel), join(siteConfig.outDir, 'raw', rel));
    }
  },
  cleanUrls: true,
  lastUpdated: true,
  // Docs link to source files (../src/...) that are not part of the site.
  ignoreDeadLinks: true,
  themeConfig: {
    nav: [{text: 'Home', link: '/'}],
    sidebar: sidebarItems(docsRoot),
    search: {provider: 'local'},
    outline: [2, 3],
    socialLinks: [{icon: 'github', link: 'https://github.com/jocosocial/tricordarr'}],
    editLink: {
      pattern: 'https://github.com/jocosocial/tricordarr/edit/main/docs/:path',
      text: 'Edit this page on GitHub',
    },
  },
});
