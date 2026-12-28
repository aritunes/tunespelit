// Read-only. Compare the browser worktree with the last source tree reviewed
// for Godot and name the native systems that need inspecting.
const {execFileSync}=require('node:child_process'),path=require('node:path'),fs=require('node:fs');
const native=path.resolve(__dirname,'..'),parent=path.dirname(native);
const browser=process.argv.find(a=>a.startsWith('--root='))?.slice(7)||
 (fs.existsSync(path.join(parent,'HopeTest','src'))?parent:native);
const portable=path.join(parent,'.tools','cmd','git.exe');
const exe=fs.existsSync(portable)?portable:'git';
const git=(...args)=>execFileSync(exe,args,{cwd:browser,encoding:'utf8',windowsHide:true}).trim();
const reviewed=fs.readFileSync(path.join(__dirname,'reviewed-tree.txt'),'utf8').trim();
const names=paths=>paths.split(/\r?\n/).filter(Boolean);
const area=file=>/welcome|world|models|dressing|layout|flora/.test(file)?'Re-export geometry, bake light, check collisions':
  /sky|air|drift|atmosphere|materials|textures|assets|shade|coast/.test(file)?'Compare lighting, fog, reflections and textures':
  /main|rules|story|player|input|feel/.test(file)?'Check interactions, controls, cart and save state':'Review browser change';
let last;
function check(){
  try{
    const files=new Set([...names(git('diff','--name-only',reviewed,'--','HopeTest/src','HopeTest/package.json')),
       ...names(git('ls-files','--others','--exclude-standard','--','HopeTest/src'))]);
    if(process.argv.includes('--remote')){
      git('fetch','--quiet','origin','main');
      for(const f of names(git('diff','--name-only',reviewed,'origin/main','--','HopeTest/src','HopeTest/package.json')))files.add(f);
    }
    const result=files.size?[...files].sort().map(f=>area(f)+'  '+f).join('\n'):'No new browser source changes since the Godot review.';
    if(last!==result)console.log(result);
    last=result;
    process.exitCode=files.size?1:0;
  }catch(e){console.error(e.message);process.exitCode=2}
}
check();
if(process.argv.includes('--watch'))setInterval(check,process.argv.includes('--remote')?300000:15000);
