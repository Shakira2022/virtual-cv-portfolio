const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

const root = path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'lib/project-screenshot-expansion.ts'), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
const moduleStub = { exports: {} };
vm.runInNewContext(compiled, { module: moduleStub, exports: moduleStub.exports, Object });
const expandedScreens = moduleStub.exports.expandedScreens;
const provenancePath = path.join(root, 'docs/capture-provenance.json');
const entries = JSON.parse(fs.readFileSync(provenancePath, 'utf8'));
const existing = new Set(entries.map(entry => entry.src));
const repos = {
  CipherLab: 'cryptography', LeafLens: 'PlantDiseaseDetection', HelpLift: 'HelpLift',
  'Phishing Detection': 'Phishing-Detection', Ncuva: 'Ncuva-MachineLearningGame',
  'Student Records': 'student-records-microservice', UniLift: 'uniliftsystem', ResHelp: 'reshelp',
};
const revisions = {
  CipherLab: '1f9b9ffb537b6256955584e175ed39c67a79edfe',
  LeafLens: 'cb75c001988e5590c5c249c63d0b88c81ac5f885',
  HelpLift: '1a30c3d2f142fc423004cc4d843899a86fcbfe7f',
  'Phishing Detection': '52f8484e7e57f50601813c4397dcedbe6dc5a4a0',
  Ncuva: '2270f6f5f8f7719767dd158372886ae1afbae8c8',
  'Student Records': 'c962b8b7b20ca030da57987dba815411c9ebb9b4',
  UniLift: '530e64c4880d2bedca10fb5c8f8e09dac5df5641',
  ResHelp: 'bf111366fd37a8ad3c5717f87d863bf50d1d9e1e',
};
let added = 0;
for (const [project, screens] of Object.entries(expandedScreens)) {
  for (const screen of screens) {
    if ((screen.src === '/projects/unilift-home.png' || screen.src === '/projects/reshelp-sign-in-workspace.png')) continue;
    if (existing.has(screen.src)) {
      const record = entries.find(entry => entry.src === screen.src);
      if (record?.captureMethod?.startsWith('Captured from the running application')) record.repositoryRevision = revisions[project];
      continue;
    }
    if (!fs.existsSync(path.join(root, 'public', screen.src.slice(1)))) throw new Error('Missing capture: ' + screen.src);
    entries.push({ project, repository: `https://github.com/Shakira2022/${repos[project]}`, repositoryRevision: revisions[project], src: screen.src,
      alt: screen.alt, caption: screen.caption, ...(screen.note ? { note: screen.note } : {}),
      captureMethod: 'Captured from the running application in an isolated local checkout on 27 Dec 2026.',
      originalParagraphs: screen.story });
    existing.add(screen.src);
    added++;
  }
}
fs.writeFileSync(provenancePath, JSON.stringify(entries, null, 2) + '\n');
console.log(`Added ${added} screenshot provenance records; ${entries.length} total.`);
