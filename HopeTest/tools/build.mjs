// One file out: index.html with everything inside, so a double-click is enough.
// node tools/build.mjs --sharez <folder> writes the copy for the shared disk: the same
// game plus the disk's way home, whole screen on a tap, and a screen that stays lit.
// node tools/build.mjs --page <folder> writes the copy for a private web page.
import { build } from 'esbuild'; import { readFileSync, writeFileSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { dirname, join } from 'node:path';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const r = await build({ entryPoints: [join(root, 'src/boot.js')], bundle: true, loader: { '.webp': 'binary', '.bin': 'binary' }, minify: true, format: 'iife', target: 'es2022', write: false, legalComments: 'none' });
const js = r.outputFiles[0].text.replace(/<\/script/g, '<\\/script'), html = readFileSync(join(root, 'src/index.html'), 'utf8');
const page = process.argv.indexOf('--page'), disk = process.argv.indexOf('--sharez'), out = Math.max(page, disk) > 0 ? join(process.argv[Math.max(page, disk) + 1], 'index.html') : join(root, 'HOPE.html'), extra = disk > 0 ? `<script type="module" src="../hub/shell.js"></script>\n<script type="module">import { goFull, keepAwake } from '../lib/phone.js'; addEventListener('click', e => { if (e.target.closest?.('#bNew,#bCont,[data-ch],#pRes')) { goFull(); keepAwake(true); } }, true);</script>\n</body>` : '</body>';
const meta = page > 0 ? '</title>\n<meta name="claude:search" content="HOPE, a first-person 3D story game prototype played in the browser. You walk through one building by a bay on the last evening of 2060, prepare it, then walk the same rooms again 220 years later. Dusk light, storm sky, overgrown atrium. Keyboard and mouse, controller or touch.">' : '</title>';
writeFileSync(out, html.replace('</title>', () => meta).replace('</body>', () => extra).replace('/*BUNDLE*/', () => `requestAnimationFrame(()=>setTimeout(()=>{${js}\n},30));`)); console.log(`${out} ${(html.length + js.length) / 1024 | 0} KB`);

// Mirror publication. Old bookmarks must run the same game, even offline.
if (disk < 0 && page < 0) {
  const { existsSync, copyFileSync } = await import('node:fs');
  copyFileSync(out,join(root,'index.html'));
  const mirror=join(root,'..','hope','dist');
  if (existsSync(join(mirror,'index.html')) && existsSync(join(root,'..','hope','prototype','index.html')))
    copyFileSync(out,join(mirror,'index.html'));
}
