// SPIKE: generates the app/(tabs) group tree. Run: node scripts/spike-generate-routes.js [destinationCount]
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..', 'app', '(tabs)');
const main = ['home', 'forums', 'seamail', 'lfg', 'schedule'];
const destinations = ['photostream','directory','favorites','performers','quartermaster','microkaraoke','boardgames','karaoke',
  'dailyThemes','hunts','map','time','faq','codeOfConduct','help','eventFeedback','performerSelf','shutternauts','regCodes',
  'huntManage','communitySupport','moderator','admin','settings','profile'];
const n = process.argv[2] ? Number(process.argv[2]) : destinations.length;
const dests = destinations.slice(0, n);
const all = [...main, ...dests];
fs.rmSync(root, {recursive: true, force: true});
const w = (rel, body) => {
  const f = path.join(root, rel);
  fs.mkdirSync(path.dirname(f), {recursive: true});
  fs.writeFileSync(f, body);
};
// A directory name is limited to 255 bytes, so 30 group names do not fit in one `(a,b,...)`. Pack into chunks.
const chunks = [];
let cur = [];
for (const g of all) {
  const next = `(${[...cur, g].join(',')})`;
  if (next.length > 240) { chunks.push(cur); cur = []; }
  cur.push(g);
}
chunks.push(cur);
for (const c of chunks) {
  const shared = `(${c.join(',')})`;
  w(`${shared}/forum/[forumID].tsx`, fs.readFileSync(path.join(__dirname, 'spike-templates', 'forum-thread.tsx'), 'utf8'));
  w(`${shared}/forum/search.tsx`, fs.readFileSync(path.join(__dirname, 'spike-templates', 'forum-search.tsx'), 'utf8'));
}
console.log(`${chunks.length} shared directories`);
const root_ = (name, route) => `import {Probe} from '#spike/Probe';
export default function Root() {
  return <Probe title='${name} root' links={[
    {label: 'forum-uuid', href: '/forum/11111111-1111-1111-1111-111111111111'},
    {label: 'forum-search', href: '/forum/search'},
    {label: 'forum-with-group', href: '/${'(' + name + ')'}/forum/22222222-2222-2222-2222-222222222222'},
  ]} />;
}
`;
// Per-group layout: re-exports the one shared stack, adds the group's own root as the anchor (so a deep link
// to a shared route still has the tab root beneath it).
const groupLayout = anchor => `export {default} from '#spike/GroupStack';
export const unstable_settings = {anchor: '${anchor}'};
`;
w('(home)/_layout.tsx', groupLayout('index'));
for (const m of main.filter(x => x !== 'home')) w(`(${m})/_layout.tsx`, groupLayout(`${m}/index`));
w('(home)/index.tsx', root_('home'));
w('(forums)/forums/index.tsx', root_('forums'));
w('(seamail)/seamail/index.tsx', root_('seamail'));
w('(lfg)/lfg/index.tsx', root_('lfg'));
w('(schedule)/schedule/index.tsx', root_('schedule'));
for (const d of dests) {
  w(`(${d})/_layout.tsx`, groupLayout(`${d}/index`));
  w(`(${d})/${d}/index.tsx`, root_(d));
  w(`(${d})/${d}/child/[childID].tsx`, `import {Probe} from '#spike/Probe';
export default function Child() { return <Probe title='${d} child' />; }
`);
}
w('_layout.tsx', fs.readFileSync(path.join(__dirname, 'spike-templates', 'tabs-layout.tsx'), 'utf8').replace('__MAIN__', JSON.stringify(main)).replace('__DESTS__', JSON.stringify(dests)));
console.log(`generated ${all.length} groups`);
