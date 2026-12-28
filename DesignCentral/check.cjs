const {execFileSync} = require('node:child_process');
const path = require('node:path');
const git = (...args) => execFileSync(process.env.HOPE_GIT || 'git', args, {
  cwd: path.resolve(__dirname, '..'), encoding: 'utf8', windowsHide: true
}).trim();
const commit = ref => git('rev-parse', '--verify', '--end-of-options', ref + '^{commit}');
const target = commit(process.argv[2] || 'origin/main');
const brief = JSON.parse(git('show', target + ':DesignCentral/latest.json'));
console.log(target, brief.id, brief.title, brief.stage);
for (const check of brief.checks) console.log('-', check);
if (!process.argv[3]) {
  console.log('No verified baseline supplied. Native parity unknown.');
} else {
  const prior = commit(process.argv[3]);
  git('merge-base', '--is-ancestor', prior, target);
  console.log('Browser changes since', prior);
  console.log(git('diff', '--name-status', prior, target, '--', 'Citadel', 'HopeTest', 'assets', 'index.html', 'launcher.css') || 'No browser file changes.');
  console.log('Native playthrough still required.');
}
