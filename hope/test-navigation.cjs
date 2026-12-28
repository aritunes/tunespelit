const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
let context={console,URLSearchParams,window:{WORLD:JSON.parse(fs.readFileSync('dist/world.js','utf8').trim().slice('window.WORLD='.length,-1)),HopeState:require('./dist/state.js'),addEventListener(){}},devicePixelRatio:1,innerWidth:1000,innerHeight:700,performance:{now:()=>0},document:{addEventListener(){},body:{classList:{toggle(){},remove(){}}},getElementById(){return {hidden:false,onclick:null,classList:{toggle(){}},style:{},addEventListener(){}}},},localStorage:{getItem(){return null}},requestAnimationFrame(){},setTimeout(){},Math};
let src=fs.readFileSync('dist/game.js','utf8');src=src.slice(0,src.indexOf('try{initRenderer();'));src+='\nupdateDevices=()=>{};updateRenderer=()=>{};window.testNav=(state)=>{s=state;rebuild();return {nav,collides,targets,faces:scene.length}};';
vm.createContext(context);vm.runInContext(src,context);let {fresh,next}=context.window.HopeState;
function check(s,start,ids){
 const {nav,collides,targets,faces}=context.window.testNav(s);const pitch=.35, ix=x=>Math.round(x/pitch),i0=ix(start[0]),j0=ix(start[1]),queue=[[i0,j0]],seen=new Set([`${i0},${j0}`]);let reached=new Set();
 while(queue.length){let [i,j]=queue.shift(),x=i*pitch,z=j*pitch,h=nav(x,z);if(h===null||collides(x,z,h))continue;
 for(let a of targets){if(Math.hypot(x-a.p[0],h+1.68-a.p[1],z-a.p[2])<a.r-.08)reached.add(a.id)}
 for(let [di,dj] of [[1,0],[-1,0],[0,1],[0,-1]]){let a=i+di,b=j+dj,k=`${a},${b}`,hh=nav(a*pitch,b*pitch);if(!seen.has(k)&&hh!==null&&Math.abs(h-hh)<.7&&!collides(a*pitch,b*pitch,hh)){seen.add(k);queue.push([a,b]);}}
 }
 console.log('era',s.era,'gate',s.founderGate,'reachable', [...reached].join(', '),'cells',seen.size,'faces',faces);for(let id of ids)assert.ok(reached.has(id), 'Unreachable '+id);return seen.size;
}
let s=fresh();check(s,[5,-6],['guide','mug','gate','radio','wheel']);
s=next(s,'guide').s;s=next(s,'mug').s;s=next(s,'shelf').s;s=next(s,'gate').s;check(s,[5,-6],['mug','gate','radio']);
let closed=next(s,'radio').s;check(closed,[-34.4,61],['kit','archive','mug','wheel','lamp','gate']);
let opened=next(next(s,'gate').s,'radio').s;check(opened,[-34.4,61],['kit','archive','wheel','lamp','gate','drain','printer']);
console.log('All 4 actual geometry/nav state reachability checks passed.');
