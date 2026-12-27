const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'lib/portfolio-projects.ts'), 'utf8');
const expanded = fs.readFileSync(path.join(root, 'lib/project-screenshot-expansion.ts'), 'utf8');
const accomScreens = JSON.parse(fs.readFileSync(path.join(root, 'lib/accom-walkthrough.json'), 'utf8'));
const additions = new Map([...expanded.matchAll(/^  (\w+|"[^"]+"): \[([\s\S]*?)^  \],/gm)].map(([, key, body]) => [
  key.replace(/^"|"$/g, ''),
  [...body.matchAll(/captured\("([^"]+)"/g)].map(([, name]) => `/projects/${name}.png`),
]));
const entries = source.split(/(?=^    title:)/m).slice(1);
let total = 0;
for (const entry of entries) {
  const title = entry.match(/title: "([^"]+)"/)?.[1];
  const shortTitle = entry.match(/shortTitle: "([^"]+)"/)?.[1];
  if (!title) continue;
  const github = entry.match(/github: "([^"]+)"/)?.[1] || '';
  const images = (shortTitle === 'Accom' ? accomScreens.map(screen => screen.src) : [...entry.matchAll(/src: "(\/projects\/[^"]+)"/g)].map(match => match[1]))
    .concat((additions.get(shortTitle) || []).filter(image => !(entry.includes('expandedScreens.UniLift.filter') && image === '/projects/unilift-home.png') && !(entry.includes('expandedScreens.ResHelp.filter') && image === '/projects/reshelp-sign-in-workspace.png')));
  const missing = images.filter(image => !fs.existsSync(path.join(root, 'public', image.slice(1))));
  total += images.length;
  console.log(`${title}: ${images.length} listed, ${missing.length} missing | ${github}`);
  for (const image of missing) console.log(`  MISSING ${image}`);
  if (missing.length) process.exitCode = 1;
}
console.log(`${total} gallery images checked.`);
