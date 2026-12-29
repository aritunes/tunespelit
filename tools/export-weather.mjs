// From the godot checkout use node tools/export-weather.mjs.
// Pass --source=../HopeTest when running from an adjoining worktree.
import {writeFileSync,readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const override=process.argv.find(s=>s.startsWith('--source='));
const source=override?pathToFileURL(resolve(override.slice(9),'src/noise.js')):new URL('../HopeTest/src/noise.js',import.meta.url);
const {weatherNoise}=await import(source.href);
const {width,data}=weatherNoise();
if(width!==512||data.length!==width*width*4)throw Error('Unexpected weather texture');
const file=new URL('../native/weather.bin',import.meta.url);
if(process.argv.includes('--check')){
  if(!readFileSync(file).equals(data))throw Error('Rebuild native/weather.bin');
}else writeFileSync(file,data);
console.log('Weather field matches the browser',width);
