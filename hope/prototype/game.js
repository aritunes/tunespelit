'use strict';
const $=id=>document.getElementById(id), W=window.WORLD, S=W.site, L=W.levels.find(l=>l.id==='L1'), H=window.HopeState;
const canvas=$('view'), clamp=(x,a,b)=>Math.max(a,Math.min(b,x)), mix=(a,b,t)=>a+(b-a)*t, vlen=a=>Math.hypot(...a), unit=a=>{let l=vlen(a)||1;return a.map(x=>x/l)}, dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0), sub=(a,b)=>a.map((x,i)=>x-b[i]), cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]], rgb=h=>[parseInt(h.slice(0,2),16)/255,parseInt(h.slice(2,4),16)/255,parseInt(h.slice(4,6),16)/255];
const C={stone:rgb('aaa99d'),rock:rgb('8d9189'),wood:rgb('906641'),oak:rgb('b98b55'),darkwood:rgb('4d3e31'),metal:rgb('59666a'),steel:rgb('b6c4c6'),glass:rgb('6f9ca5'),carpet:rgb('777d7c'),oldcarpet:rgb('464b45'),rust:rgb('83583b'),moss:rgb('466441'),green:rgb('37523e'),pine:rgb('344c3d'),sea:rgb('3d6374'),stream:rgb('648c9b'),light:rgb('ffc778'),white:rgb('ece6d0'),black:rgb('263033'),sign:rgb('ebdfc4'),sky:rgb('e1c4a4'),cloth:rgb('646a60')};
const renderMode=new URLSearchParams(globalThis.location?.search).get('render'),reducedMotion=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const saveKey='HOPE2060-tunespelit-v1';let s=H.fresh(), cam={x:5,z:-6,h:0,yaw:Math.PI,pitch:0}, paused=true, started=false, busy=false, wrist=false, scan=false, flash=false, time=0, last=performance.now(), frame=0, transition=false, keys={}, touch={x:0,y:0}, hovered=null, scene=[], collisions=[], targets=[], noteId=0, audioCtx=null, bob=0, wheelAngle=0;
function save(){try{localStorage.setItem(saveKey,JSON.stringify({s,cam,flash,scan}));$('continue').hidden=false;}catch(e){}}
function readSave(){try{let d=JSON.parse(localStorage.getItem(saveKey));if(!d||d.s.version!==1||!Number.isFinite(d.cam.x)||!Number.isFinite(d.cam.z)||(d.s.era!==2060&&d.s.era!==2280))return null;return d;}catch(e){return null}}
if(readSave())$('continue').hidden=false;
function rng(seed){return()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}}
const rnd=rng(2060);
function face(pts,col,mat=0,dyn=0){
 let n=unit(cross(sub(pts[1],pts[0]),sub(pts[2],pts[0])));let c=col.map(x=>clamp(x,0,1));scene.push({p:pts,n,c,m:mat,d:dyn});
}
function box(x,y,z,w,h,d,c,mat=0,coll=false,dyn=0){
 if(w<=0||h<=0||d<=0)return;const a=x-w/2,b=x+w/2,l=z-d/2,r=z+d/2,lo=y,hi=y+h;
 let p=[[a,lo,l],[b,lo,l],[b,lo,r],[a,lo,r],[a,hi,l],[b,hi,l],[b,hi,r],[a,hi,r]];
 for(let ids of [[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7],[4,5,6,7],[3,2,1,0]])face(ids.map(i=>p[i]),c,mat,dyn);
 if(coll&&h>.24)collisions.push({a,b,l,r,lo,hi});
}
function flat(x,z,w,d,y,c,mat=0){face([[x-w/2,y,z-d/2],[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2]],c,mat)}
function cylinder(x,y,z,rad,h,c,mat=0,n=12,dyn=0){
 for(let i=0;i<n;i++){let a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n,pa=[x+rad*Math.cos(a),y,z+rad*Math.sin(a)],pb=[x+rad*Math.cos(b),y,z+rad*Math.sin(b)],qa=[pa[0],y+h,pa[2]],qb=[pb[0],y+h,pb[2]];face([pa,pb,qb,qa],c,mat,dyn);face([[x,y+h,z],qa,qb],c,mat,dyn)}
}
function segment(a,b,r,c,mat=2,n=6,dyn=0){
 const vec=unit(sub(b,a)),u=unit(cross(vec,Math.abs(vec[1])>.8?[1,0,0]:[0,1,0])),v=unit(cross(vec,u));
 for(let i=0;i<n;i++){let f=j=>u.map((e,k)=>r*(e*Math.cos(2*Math.PI*j/n)+v[k]*Math.sin(2*Math.PI*j/n))),p=f(i),q=f(i+1);face([a.map((e,k)=>e+p[k]),a.map((e,k)=>e+q[k]),b.map((e,k)=>e+q[k]),b.map((e,k)=>e+p[k])],c,mat,dyn);}
}
function cone(x,y,z,r,h,c,mat=4,n=8){
 for(let i=0;i<n;i++){let a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n;face([[x+r*Math.cos(a),y,z+r*Math.sin(a)],[x+r*Math.cos(b),y,z+r*Math.sin(b)],[x,y+h,z]],c,mat)}
}
function plank(x,z,w,d,y,c){box(x,y,z,w,.08,d,c,1);}
function table(x,z,w=2,d=1,c=C.oak){collisions.push({a:x-w/2,b:x+w/2,l:z-d/2,r:z+d/2,lo:0,hi:1.0});box(x,.92,z,w,.075,d,c,1,true);for(let dx of [-w*.42,w*.42])for(let dz of [-d*.4,d*.4])box(x+dx,0,z+dz,.09,.92,.09,C.metal,2);}
function chair(x,z){box(x,.48,z,.6,.08,.56,C.wood,1,true);box(x,.5,z+.27,.6,.62,.08,C.wood,1);for(let dx of [-.25,.25])for(let dz of [-.22,.22])box(x+dx,0,z+dz,.06,.5,.06,C.steel,2)}
function mugAt(x,z,y,damp){const col=damp?C.oldcarpet:C.white;cylinder(x,y,z,.135,.23,col,0,16);cylinder(x,y+.22,z,.112,.012,C.darkwood,0,16);for(let i=0;i<10;i++){let a=i*2*Math.PI/10,b=(i+1)*2*Math.PI/10;segment([x+.14+.12*Math.cos(a),y+.115+.12*Math.sin(a),z],[x+.14+.12*Math.cos(b),y+.115+.12*Math.sin(b),z],.025,col,0,5)}}
function crate(x,y,z,w=.8,h=.5,d=.6,c=C.metal){box(x,y,z,w,h,d,c,2,true);box(x,y+h,z,w+.04,.05,d+.04,C.steel,2);for(let dx of [-w*.34,w*.34])box(x+dx,y+.03,z-d/2-.012,.08,h-.02,.02,C.black,2)}
function plant(x,z,y,scale=1){cylinder(x,y,z,.16*scale,.24*scale,C.darkwood,0,8);for(let j=0;j<7;j++){let a=j*2.4;segment([x,y+.2*scale,z],[x+.3*scale*Math.cos(a),y+(.45+(j%3)*.14)*scale,z+.3*scale*Math.sin(a)],.025,C.moss,4,4);cone(x+.3*scale*Math.cos(a),y+.4*scale,z+.3*scale*Math.sin(a),.16*scale,.35*scale,C.moss,4,5)}}
function pine(x,z,y,k){cylinder(x,y,z,.11*k,1.9*k,C.darkwood,1,6);for(let l=0;l<3;l++)cone(x,y+.9*k+l*.75*k,z,(1.1-.18*l)*k,1.7*k,C.pine,4,7)}
function lightFixture(x,z,y,on){box(x,y,z,.22,.34,.22,C.metal,2);box(x,y+.1,z,.23,.15,.23,on?C.light:C.black,on?6:2);}
function target(id,label,x,y,z,desc,r=2.3){targets.push({id,label,p:[x,y,z],desc,r})}
const FONT={
A:['01110','10001','10001','11111','10001','10001','10001'],B:['11110','10001','10001','11110','10001','10001','11110'],C:['01111','10000','10000','10000','10000','10000','01111'],D:['11110','10001','10001','10001','10001','10001','11110'],E:['11111','10000','10000','11110','10000','10000','11111'],F:['11111','10000','10000','11110','10000','10000','10000'],G:['01111','10000','10000','10111','10001','10001','01110'],H:['10001','10001','10001','11111','10001','10001','10001'],I:['11111','00100','00100','00100','00100','00100','11111'],J:['00111','00010','00010','00010','10010','10010','01100'],K:['10001','10010','10100','11000','10100','10010','10001'],L:['10000','10000','10000','10000','10000','10000','11111'],M:['10001','11011','10101','10101','10001','10001','10001'],N:['10001','11001','10101','10011','10001','10001','10001'],O:['01110','10001','10001','10001','10001','10001','01110'],P:['11110','10001','10001','11110','10000','10000','10000'],Q:['01110','10001','10001','10001','10101','10010','01101'],R:['11110','10001','10001','11110','10100','10010','10001'],S:['01111','10000','10000','01110','00001','00001','11110'],T:['11111','00100','00100','00100','00100','00100','00100'],U:['10001','10001','10001','10001','10001','10001','01110'],V:['10001','10001','10001','10001','10001','01010','00100'],W:['10001','10001','10001','10101','10101','11011','10001'],X:['10001','10001','01010','00100','01010','10001','10001'],Y:['10001','10001','01010','00100','00100','00100','00100'],Z:['11111','00001','00010','00100','01000','10000','11111'],'0':['01110','10001','10011','10101','11001','10001','01110'],'1':['00100','01100','00100','00100','00100','00100','01110'],'2':['01110','10001','00001','00010','00100','01000','11111'],'5':['11111','10000','11110','00001','00001','10001','01110'],'6':['01110','10000','11110','10001','10001','10001','01110'], ' ':Array(7).fill('00000'),'-':['00000','00000','00000','11111','00000','00000','00000']};
function sign(txt,x,y,z,size,c=C.sign,dir=1){txt=txt.toUpperCase();let w=txt.length*size*6;for(let i=0;i<txt.length;i++){let rows=FONT[txt[i]]||FONT[' '];for(let j=0;j<7;j++){let row=rows[j];for(let k=0;k<5;k++){if(row[k]!=='1')continue;let end=k;while(end+1<5&&row[end+1]==='1')end++;let xx=x+dir*((i*6+(k+end)/2)*size-w/2),yy=y+(6-j)*size;box(xx,yy,z,size*(end-k+1)*.92,size*.86,.018,c,0);k=end}}}}
function nearLine(x,z,pts){let best={d:1e9,h:0};for(let i=0;i<pts.length-1;i++){let a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1),0,1),d=Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);if(d<best.d)best={d,h:mix(a[2],b[2],t)-60};}return best}
const roadPts=S.visitor_road, approach=S.approach_road, padLink=[[-36,59,69.5],[-27,64,69.5]], servicePath=[[40,-1,60],[59.7,-1,60],[60.1,5.5,61.2],[65.4,6.1,62.2],[68,11,62.9]];
const navRects=[...L.rooms.filter(r=>['RECEPTION','ATRIUM','HYDRO_GALLERY','L1_MAIN_SPINE','STAIR_A','STAIR_B','L1_FREIGHT_LINK'].includes(r.id)).map(r=>[...r.rect,0]),[-2,-10,43,0,0],[-41,54,-31,64,9.5]];
function nav(x,z){for(const [a,b,c,d,h] of navRects)if(x>=a+.13&&x<=c-.13&&z>=b+.13&&z<=d-.13)return h; // permit crossings on continuous boundaries
 for(const [a,b,c,d,h] of navRects)if(x>=a-.06&&x<=c+.06&&z>=b-.06&&z<=d+.06)return h;
 let best=null;for(const [p,width] of [[roadPts,3],[approach,3],[padLink,1.6],[servicePath,1.1]]){let o=nearLine(x,z,p);if(o.d<width&&(!best||o.d<best.d))best=o;}
 return best?best.h:null}
function terrain(x,z){let y=0,p=S.profile;for(let i=0;i<p.length-1;i++)if(z>=p[i][0]&&z<p[i+1][0]){y=mix(p[i][1],p[i+1][1],(z-p[i][0])/(p[i+1][0]-p[i][0]));break;}if(z>=p[p.length-1][0])y=74;let base=y-60+Math.sin(x*.17)*Math.sin(z*.11)*.5;if(x>65&&z>-12)base+=8*clamp((x-65)/30,0,1);let n=nav(x,z);return n===null?base:n-.2}
function ribbon(pts,width,c,mat){for(let i=0;i<pts.length-1;i++){const a=pts[i],b=pts[i+1],dx=b[0]-a[0],dz=b[1]-a[1],len=Math.hypot(dx,dz)||1,ux=-dz/len*width/2,uz=dx/len*width/2;face([[a[0]+ux,a[2]-60+.025,a[1]+uz],[a[0]-ux,a[2]-60+.025,a[1]-uz],[b[0]-ux,b[2]-60+.025,b[1]-uz],[b[0]+ux,b[2]-60+.025,b[1]+uz]],c,mat)}}
function wall(r,side,a,b,lo,hi,col,mat=0,coll=false){if(b-a<.025||hi-lo<.025)return;let [x,z,X,Z]=r.rect;if(side==='S'||side==='N')box((a+b)/2,lo,side==='S'?z:Z,b-a,hi-lo,.20,col,mat,coll);else box(side==='W'?x:X,lo,(a+b)/2,.20,hi-lo,b-a,col,mat,coll)}
function buildRooms(future){
 let valid=L.rooms.filter(r=>['RECEPTION','ATRIUM','HYDRO_GALLERY'].includes(r.id));
 for(const r of L.rooms){
 let [x,z,X,Z]=r.rect;if(r.kind==='riser'||r.kind==='corridor'){flat((x+X)/2,(z+Z)/2,X-x,Z-z,0,C.stone,0);if(r.kind==='corridor')box((x+X)/2,3.8,(z+Z)/2,X-x,.22,Z-z,C.stone,0);continue;}
 let cap=r.id==='ATRIUM'?8:((r.id==='HYDRO_GALLERY')?7:5.7);
 let isPublic=r.kind==='public';
 let col=isPublic?(future?C.darkwood:C.oak):C.stone;
 let floor=r.id==='ATRIUM'?(future?C.oldcarpet:C.carpet):C.stone;
 if(valid.includes(r)){for(let u=x;u<X-.001;u+=1.18)for(let v=z;v<Z-.001;v+=1.18){let a=Math.min(1.18,X-u),b=Math.min(1.18,Z-v),k=.93+.065*Math.sin(u*19.7+v*12.3);flat(u+a/2,v+b/2,a,b,0,floor.map(t=>t*k),r.id==='ATRIUM'?5:0);}}else flat((x+X)/2,(z+Z)/2,X-x,Z-z,0,floor,0);
 if(r.id!=='ATRIUM')box((x+X)/2,cap,(z+Z)/2,X-x,.2,Z-z,C.stone,0);
 for(let [side,A,B] of [['S',x,X],['N',x,X],['W',z,Z],['E',z,Z]]){
 let wins=r.windows.filter(w=>w.side===side).map(w=>[w.from_,w.to]);let ds=r.doors.filter(d=>d.side===side).map(d=>[d.center-d.width/2,d.center+d.width/2]);
 for(let adj of L.rooms){if(adj===r)continue;let [ax,az,aX,aZ]=adj.rect,opp={S:'N',N:'S',W:'E',E:'W'}[side],same=side==='S'?Math.abs(z-aZ)<.01:side==='N'?Math.abs(Z-az)<.01:side==='W'?Math.abs(x-aX)<.01:Math.abs(X-ax)<.01;if(same)for(let dd of adj.doors.filter(d=>d.side===opp&&d.center>A&&d.center<B))ds.push([dd.center-dd.width/2,dd.center+dd.width/2]);}
 let cuts=[A,B,...wins.flat(),...ds.flat()].map(p=>clamp(p,A,B)).sort((a,b)=>a-b);for(let i=0;i<cuts.length-1;i++){let a=cuts[i],b=cuts[i+1],m=(a+b)/2;if(b-a<.02)continue;
 if(ds.some(([s,e])=>m>=s&&m<=e)){wall(r,side,a,b,2.7,cap,col,1);if(!valid.includes(r))wall(r,side,a,b,0,2.65,C.metal,2,true);}
 else if(wins.some(([s,e])=>m>=s&&m<=e)){wall(r,side,a,b,0,.4,C.stone,0,true);wall(r,side,a,b,cap-.32,cap,C.stone);let count=Math.ceil((b-a)/2.5);
 for(let j=0;j<=count;j++){let mid=a+(b-a)*j/count;wall(r,side,mid-.045,mid+.045,.4,cap-.32,C.metal,2)}
 // physical window boundaries remain nonwalkable; glass absence in future shown by pane frames.
 const outer=r.id==='ATRIUM'&&side==='S';
 if(!future||!outer){for(let j=0;j<count;j++){let m=a+(b-a)*(j+.5)/count;wall(r,side,m-.025,m+.025,.45,cap-.35,C.glass,2)}} 
 if(future){for(let j=0;j<count;j++){if(j%3===0)wall(r,side,a+(b-a)*j/count,a+(b-a)*(j+.18)/count,.4,cap-.4,C.rust,2)}}
 // collision at intact architecture boundary outside the door
 let [xx,zz,XX,ZZ]=r.rect;collisions.push(side==='S'||side==='N'?{a,b,l:(side==='S'?zz:ZZ)-.07,r:(side==='S'?zz:ZZ)+.07,lo:0,hi:cap}:{a:(side==='W'?xx:XX)-.07,b:(side==='W'?xx:XX)+.07,l:a,r:b,lo:0,hi:cap});
 }else wall(r,side,a,b,0,cap,col,isPublic?1:0,true);
 }
 }
 }
 // Secure perimeter of slice's spine and doors to unimplemented areas: no invented access.
 box(4.5,0,21,7,.2,.3,C.stone,0);box(4.5,0,21,7,2.7,.3,C.metal,2,true);
 box(57,0,21,4,2.7,.3,C.metal,2,true);
 // Atrium roof structure, ribs and opaque side panels; same structural rhythm in both eras.
 for(let v=0;v<=14.1;v+=2.8){segment([18,7.8,v],[30.5,11.8,v],.10,C.metal,2);segment([30.5,11.8,v],[43,7.8,v],.10,C.metal,2);}
 for(let u of [18,22.2,26.4,30.5,34.6,38.8,43]){let y=11.8-4*Math.abs(u-30.5)/12.5;segment([u,y,0],[u,y,14],.09,C.metal,2)}
 for(let i=0;i<5;i++){if(future&&i>1)continue;let v=i*2.8;face([[18,7.84,v],[22.2,9.18,v],[22.2,9.18,v+2.7],[18,7.84,v+2.7]],future?C.rust:C.stone,2)}
 // fixed wood wall trim + light strips.
 for(let x=19;x<42;x+=.45){if(x>26.9&&x<29.1)continue;box(x,.15,13.87,.07,6.4,.06,future?C.darkwood:C.wood,1)}
 for(let x=20;x<42;x+=4.5){box(x,6.65,13.72,2.5,.07,.07,future?C.metal:C.light,future?2:6)}
 box(30.5,4.4,13.72,7.6,1.4,.12,future?C.rock:C.stone,0);sign('HOPE 2060',30.5,4.75,13.62,.108,future?C.stone:C.black,-1);
 // Signs on corridor-facing sides and street.
 box(5,2.9,-.17,4.0,.6,.06,C.black,2);sign('RECEPTION',5,3.03,-.21,.064,C.sign,-1);
 box(28,2.86,14.18,7,.55,.08,C.black,2);sign('ATRIUM',28,2.99,14.24,.064,C.sign,1);
 box(47,2.87,14.18,7,.58,.08,C.black,2);sign('MICRO HYDRO',47,2.99,14.24,.064,C.sign,1);
 box(31,2.9,20.78,10,.6,.05,C.black,2);sign('HERITAGE   -   HYDRO',31,3.01,20.71,.053,C.sign,-1);
}
function wheel(future,protectedChoice){
 const x=55,y=1.4,z=7,rad=.9,damaged=future&&!protectedChoice&&!s.repaired;
 const color=future?(protectedChoice?C.darkwood:C.rust):C.wood;
 // x-axis wheel, actual 1.8 metre diameter, one routed ditch. Rotation attribute is 1.
 for(let i=0;i<24;i++){
 let a=i*2*Math.PI/24,b=(i+1)*2*Math.PI/24;
 for(const xx of [x-.20,x+.20])segment([xx,y+rad*Math.cos(a),z+rad*Math.sin(a)],[xx,y+rad*Math.cos(b),z+rad*Math.sin(b)],.065,color,1,5,1);
 }
 for(let i=0;i<8;i++){if(damaged&&[1,3,5].includes(i))continue;let a=i*2*Math.PI/8,ey=y+.78*Math.cos(a),ez=z+.78*Math.sin(a);segment([x-.20,y,z],[x-.20,ey,ez],.055,color,1,5,1);segment([x+.20,y,z],[x+.20,ey,ez],.055,color,1,5,1);let p=[Math.cos(a),Math.sin(a)];face([[x-.23,ey-.13*p[1],ez+.13*p[0]],[x+.23,ey-.13*p[1],ez+.13*p[0]],[x+.23,ey+.13*p[1],ez-.13*p[0]],[x-.23,ey+.13*p[1],ez-.13*p[0]]],color,1,1)}
 segment([54.45,y,z],[55.67,y,z],.085,C.steel,2,12,1);
 box(54.5,0,7,.34,1.1,.65,C.stone,0,true);box(55.57,0,7,.34,1.1,.65,C.stone,0,true);
 box(56.13,.77,7,.7,.62,.6,damaged?C.rust:C.metal,2,true);box(56.13,1.41,7,.65,.1,.56,C.black,2);
 // Engine meter sign and lamp output fixture; visible cable.
 box(53.3,.6,7,.45,.67,.30,C.metal,2,true);box(53.3,1.21,6.83,.39,.15,.06,s.lit||!future?C.light:C.black,s.lit||!future?6:2);
 box(53.3,0,5.7,.28,1.25,.28,C.metal,2,true);lightFixture(53.3,5.7,1.25,s.lit||!future);segment([53.3,.28,5.7],[53.3,.28,7],.025,C.black,2);
 target('wheel','inspect / service wheel',54.5,1.3,6.55,'WOOD / STEEL · mechanical condition',2.9);
 if(future)target('lamp','connect local light',53.3,1.25,5.7,'LOCAL LED CIRCUIT · 5 W',2.4);
}
function rebuild(){
 scene=[];collisions=[];targets=[];let future=s.era===2280, protectedChoice=s.founderGate==='closed', damaged=future&&!protectedChoice;
 const r=rng(2280);
 document.body.classList.toggle('future',future);document.body.classList.remove('storm');
 // Sea and headland. Based on shared v0.8 site profile; keep vista and city on actual fixed bearing.
 flat(0,-6100,22000,12100,-60,C.sea,3);
 for(let z=-49;z<85;z+=3){for(let x=-78;x<105;x+=3){
 let inside=(x>-2&&x<59&&z>-1&&z<39);if(inside)continue;
 let a=[x,terrain(x,z),z],b=[x+3,terrain(x+3,z),z],c=[x+3,terrain(x+3,z+3),z+3],d=[x,terrain(x,z+3),z+3];
 face([a,d,c,b],C.rock.map(v=>v*(.82+.25*r())),0);}}
 // Far coastline & city. Not explorable; same footprints.
 let cc=S.city_center_local;flat(cc[0],cc[1],1700,800,-59,C.rock,0);
 for(let i=0;i<40;i++){let x=cc[0]-650+(i%14)*96,z=cc[1]+Math.floor(i/14)*100,hh=40+r()*190;let futureH=future?(i%9===1?hh*.7:7+r()*35):hh;box(x,-60,z,38+r()*45,futureH,42+r()*36,future?C.rock:C.stone,0);if(!future)box(x,-58+futureH,z,30,.8,30,C.light,6)}
 // Road and service walkway as registered. Connector on the north flank is slice-specific grade study.
 for(let [p,w] of [[roadPts,5.5],[approach,5.5],[padLink,3],[servicePath,2.2]])ribbon(p,w,future?C.rock:C.stone,0);
 flat(20.5,-5,45,10,0,C.stone,0);flat(-36,59,10,10,9.5,C.stone,0);
 // rail at seaward terrace, away from entrance
 for(let x=-1.8;x<=42;x+=2.2){box(x,0,-9.9,.065,1.05,.065,C.metal,2);if(x<40)segment([x,1.04,-9.9],[x+2.2,1.04,-9.9],.03,C.steel,2)}
 box(65,.3,1,3,4,5,C.rock,0);
 // Hillside pines and low shrubs outside the routes, stable random seed.
 for(let i=0;i<118;i++){let x=-75+r()*170,z=-5+r()*90;if((x>-4&&x<64&&z<42)||nav(x,z)!==null||nearLine(x,z,S.creek).d<3)continue;let y=terrain(x,z);if(y>=-2)pine(x,z,y,.7+r()*1.35)}
 // Main creek always visible; single diverted branch only while gate open. Both share unchanged source/discharge.
 ribbon(S.creek,1.22,C.stream,3);if(s.gateOpen)ribbon(S.hydro_branch,.42,C.stream,3);
 // outdoor gate at registered branch; handle position visibly changes.
 box(68,2.7,11,.34,.6,1.25,C.rock,0);box(67.82,3.0,11,.17,.80,.85,C.metal,2);
 box(67.67,s.gateOpen?3.47:2.91,11,.13,.50,.68,future?C.rust:C.steel,2);
 segment([67.65,3.45,11],[67.15,s.gateOpen?3.74:3.25,11],.075,C.steel,2);
 target('gate',s.gateOpen?'close outdoor diversion':'open outdoor diversion',67.5,3.6,11,'DIVERSION GATE · CREEK BYPASS',3.3);
 // Superstructure and rooms.
 buildRooms(future);
 // Exterior vehicle or landing pod, real 3D stand-in.
 if(!future){box(8,.32,-6.8,3.6,.7,1.65,C.metal,2,true);box(8,1.02,-6.8,1.85,.56,1.5,C.glass,2);for(let x of [6.8,9.2])for(let z of [-7.65,-5.95])cylinder(x,.04,z,.36,.25,C.black,2,10)}
 else{
 box(-36,9.5,59,2.7,1.9,3.5,C.white,0,true);box(-36,11.4,59,2.1,.55,2.7,C.stone,0);box(-36,10.05,57.22,1.8,1.4,.12,C.glass,2);box(-36,9.50,56.8,1.5,.12,1.1,C.metal,2);lightFixture(-34.2,57.45,9.5,true);crate(-34.15,9.5,59,.70,.55,.64,C.metal);target('kit','collect expedition kit',-34.15,10.15,59,'FIELD BATTERY · SCANNER · LIGHT',2.8);
 }
 // Reception interior / signage / premium science display.
 box(5.2,0,4.4,3.2,1.03,1.3,C.stone,0,true);box(5.2,1.03,4.4,3.3,.11,1.43,future?C.darkwood:C.oak,1);box(5.2,1.14,4.5,.65,.47,.12,C.black,2);box(5.2,1.21,4.425,.54,.30,.02,!future?C.light:C.black,!future?6:2);
 target('guide','view reception guide',5.2,1.3,3.7,'WELCOME // LOCAL GUIDE',3.1);
 if(!future){box(7.5,0,4,1,.08,1,C.steel,2);for(let i=0;i<3;i++){cylinder(7.5,.18+i*.58,4,.18,.45,C.glass,2,8)}}
 // Architectural detail on fixed reception wall, with real framed plaque/inset trim.
 for(let x=1.35;x<17.9;x+=.40){if(x>4.0&&x<6.0)continue;box(x,.12,13.86,.055,4.9,.05,future?C.darkwood:C.wood,1)}
 for(let z=1.5;z<13.8;z+=2.4){box(2.1,5.25,z,2.0,.085,.12,future?C.metal:C.light,future?2:6);}
 box(9.2,2.04,13.71,6.0,1.45,.12,C.stone,0);
 sign('COASTAL CITADEL',9.2,2.88,13.61,.062,C.black,-1);sign('RESEARCH  -  HERITAGE',9.2,2.28,13.61,.043,C.black,-1);
 // reception seating and cafe
 for(let x of [10.5,14.4]){table(x,5.2,1.45,.95,future?C.darkwood:C.oak);chair(x,4.15);chair(x,6.25)}
 box(4,0,10.5,4.8,1.0,1.3,C.stone,0,true);box(4,1.02,10.5,4.95,.11,1.45,C.wood,1);
 for(let i=0;i<5;i++)cylinder(2.4+i*.7,1.13,10.4,.12,.19,C.steel,2,10);
 // Atrium welcome desk / visible legacy props.
 box(21.85,0,6.1,5.3,1.05,2,C.stone,0,true);box(21.85,1.05,6.1,5.4,.11,2.1,future?C.darkwood:C.wood,1);box(22.5,1.16,6.2,.95,.50,.12,C.black,2);box(22.5,1.20,6.13,.84,.40,.02,!future?C.light:C.black,!future?6:2);
 // two distinct persistent slots with physical surfaces, no scripted marker in 2280.
 table(31.3,9.9,2.45,1.1,future?C.darkwood:C.oak);
 chair(31.3,11.0);chair(30.4,8.85);
 box(34.1,.48,1.15,3.3,.15,1.0,future?C.darkwood:C.oak,1,true);
 let slots={table:[31.3,9.9,1.0],shelf:[34.1,1.15,.63]};
 if(s.mug!=='held'){let q=slots[s.mug]||slots.table;mugAt(q[0],q[1],q[2],false);target('mug',future?'inspect ceramic mug':'pick up ceramic mug',q[0],q[2]+.16,q[1],'CERAMIC · heat-fired body',2.8);}
 if(!future&&s.carrying){target('table','place mug on table',31.3,1,9.9,'TABLE SURFACE',2.7);target('shelf','place mug on window shelf',34.1,.74,1.15,'SHELF SURFACE',2.7)}
 // Showcase object and engraved plaque.
 box(40,0,5,2,0.86,2,C.stone,0,true);cylinder(40,.86,5,.24,.53,C.steel,2,12);segment([40,1.2,5],[39.7,2.1,5],.15,C.steel,2);segment([39.7,2.1,5],[40.4,2.4,5],.12,C.steel,2);segment([40.4,2.4,5],[40.75,2.1,5],.08,C.metal,2);box(40,1.05,3.98,1.4,.38,.07,C.black,2);sign('ROBOTICS',40,1.11,3.91,.026,C.sign,-1);
 box(37,2.0,13.76,8,1.35,.10,C.stone,0);sign('BUILD FOR THOSE',37,2.82,13.66,.067,C.black,-1);sign('WHO COME AFTER US',37,2.22,13.66,.051,C.black,-1);
 // Desk radio at a reachable front-side table.
 box(24.8,0,10.7,1.65,.90,.75,C.stone,0,true);box(24.8,.90,10.7,1.75,.09,.8,C.wood,1);box(24.8,.99,10.7,.48,.27,.25,C.black,2);box(24.8,1.02,10.54,.34,.10,.01,C.light,6);segment([25.0,1.23,10.75],[25.0,1.65,10.75],.02,C.steel,2);
 if(!future)target('radio','answer priority call',24.8,1.17,10.45,'FOUNDER // incoming private call',2.7);
 // 2280 diagnostics crystal, not an omniscient marker.
 if(future&&!s.archive){box(23.4,1.16,5.55,.18,.12,.18,C.glass,2);box(23.4,1.28,5.55,.15,.015,.15,C.steel,2);target('archive','recover optical crystal',23.4,1.28,5.55,'SILICA  · archived facility schema · reader required',2.6);}
 // Same original landscaping; nature takes over through failed panes.
 for(let [x,z,k] of [[19,1,1.9],[42,1,1.6],[2,12,1.4],[30,12.8,1.2]])plant(x,z,0,k);
 if(future){
 for(let i=0;i<50;i++){let x=19+r()*23,z=r()*13.8;if(z<2.8||(damaged&&x>35&&z>10)){flat(x,z,.35+r()*1.4,.35+r()*1.2,.016,C.moss,4);if(i%3===0)plant(x,z,0,.5+r()*.7)}
 if(i%4===0){box(x,0,z,.25+r()*.45,.09+r()*.12,.3+r()*.45,C.rock,0)}}
 for(let i=0;i<9;i++){let x=19+r()*23,z=.4+r()*2;box(x,.01,z,.3,.03,.35,C.glass,2)}
 if(damaged){ // authored local spill scar, no global hydraulics.
 for(let i=0;i<19;i++){let x=47-i*.78,z=14.9+Math.sin(i*.22)*1.1;flat(x,z,1.5,1.2,.026,C.oldcarpet,5);if(i%3===0)flat(x,z-.6,.9,.9,.031,C.stream,3)}
 for(let i=0;i<20;i++){let x=29+r()*13,z=11.7+r()*2.2;flat(x,z,1.1,1.1,.021,i%4?C.moss:C.stream,i%4?4:3)}
 }
 }
 // Hydro stone channel, one operating wheel, simple protected service gallery.
 box(55,-.02,7,3.15,.24,2.45,C.rock,0);
 box(55,.2,8.25,3.15,.27,.20,C.stone,0);box(55,.2,5.75,3.15,.27,.20,C.stone,0);
 if(s.gateOpen)flat(55,7,2.9,2.2,.25,C.stream,3);
 wheel(future,protectedChoice);
 box(50.9,0,9.7,2.4,.92,1.0,C.stone,0,true);box(50.9,.92,9.7,2.5,.08,1.1,C.wood,1);box(50.9,1,9.7,.9,.7,.8,C.metal,2);box(50.9,1.13,9.27,.68,.43,.04,C.black,2);box(50.9,1.27,9.23,.56,.05,.05,s.printed?C.light:C.metal,s.printed?6:2);
 if(future&&damaged){
 target('printer','fabricate replacement paddle',50.9,1.45,9.13,'PORTABLE FABRICATION · capsule reserve',2.5);
 if(!s.cleared){for(let i=0;i<10;i++){let x=56.7+r()*1.2,z=4.5+r()*1.2;box(x,.06,z,.38+r()*.35,.14+r()*.4,.26+r()*.2,i%2?C.rock:C.rust,0)}}
 target('drain','clear tailrace debris',56.9,.6,5.15,'SILT / OBSTRUCTION',2.6);
 }
 crate(51.5,0,12.7,.85,.66,.68,protectedChoice?C.metal:C.rust);crate(50.5,0,12.7,.85,.50,.83,C.metal);
 box(48.5,2.0,13.78,3.4,1.4,.10,C.stone,0);sign('MICRO HYDRO',48.5,2.80,13.67,.048,C.black,-1);sign('5 W',48.5,2.23,13.67,.065,C.black,-1);
 // Small outdoor/buffer directional signs.
 box(18,0,-.8,.12,2.0,.12,C.metal,2);box(18,1.4,-.8,3.4,.5,.12,C.black,2);sign('ATRIUM',18,1.58,-.88,.052,C.sign,-1);
 box(42.1,0,-.65,.12,2,.12,C.metal,2);box(42.1,1.4,-.65,3.7,.5,.12,C.black,2);sign('CREEK GATE',42.1,1.56,-.74,.043,C.sign,-1);
 // actual local lighting only once connected
 updateRenderer();
 updateDevices();
}
let webgl=null, g2=null, program=null, buffer=null, count=0, attrs={},unifs={},renderer='CPU';
const VS=`
attribute vec3 p;attribute vec3 n;attribute vec3 c;attribute float m;attribute float dyn;
uniform vec3 cam,right,up,forward;uniform float f,asp,angle;
varying vec3 wp,nrm,base;varying float mat,dep;
void main(){vec3 P=p,N=n;if(dyn>0.5){float co=cos(angle),si=sin(angle);vec2 v=P.yz-vec2(1.4,7.0);P.yz=vec2(co*v.x-si*v.y,si*v.x+co*v.y)+vec2(1.4,7.0);N.yz=vec2(co*N.y-si*N.z,si*N.y+co*N.z);}
vec3 q=P-cam;float z=dot(q,forward);wp=P;nrm=N;base=c;mat=m;dep=z;gl_Position=vec4(dot(q,right)*f/asp,dot(q,up)*f,1.000012*z-0.12,z);}
`;
const FS=`
precision highp float;varying vec3 wp,nrm,base;varying float mat,dep;
uniform vec3 cam,forward;uniform float future,flash,lit,t,storm;uniform vec3 fogCol;
float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float noise(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
return mix(mix(mix(hash(i),hash(i+vec3(1.,0.,0.)),f.x),mix(hash(i+vec3(0.,1.,0.)),hash(i+vec3(1.,1.,0.)),f.x),f.y),
mix(mix(hash(i+vec3(0.,0.,1.)),hash(i+vec3(1.,0.,1.)),f.x),mix(hash(i+vec3(0.,1.,1.)),hash(i+vec3(1.,1.,1.)),f.x),f.y),f.z);}
void main(){vec3 n=normalize(nrm);if(!gl_FrontFacing)n=-n;vec3 color=base;
float grit=noise(wp*10.0)*.20+noise(wp*1.3)*.14; color*=.85+grit;
if(mat>.5&&mat<1.5){float grain=sin(wp.x*63.0+wp.z*55.0+noise(wp*2.7)*3.9)*.055+noise(wp*vec3(14.,1.,14.))*.12;color*=.91+grain;}
if(mat>1.5&&mat<2.5){color*=.93+noise(wp*32.)*.09;}
if(mat>2.5&&mat<3.5){float v=sin(wp.x*4.+wp.z*3.+t*1.6)*sin(wp.z*6.-t*.7);color*=.90+.10*v;color+=vec3(.09,.12,.13)*pow(max(0.,sin(wp.x*7.+wp.z*4.+t*1.1)),14.);}
if(mat>3.5&&mat<4.5){color*=.75+noise(wp*18.)*.4;}
if(mat>4.5&&mat<5.5){vec2 tile=fract(wp.xz*1.2);float seam=step(.987,max(tile.x,tile.y));color*=1.-seam*.25;color*=.87+noise(wp*22.)*.21;}
float outside=step(wp.z,-.2)+step(wp.x,-.1)+step(59.1,wp.x)+step(38.1,wp.z);outside=clamp(outside,0.,1.);
float d=length(wp-cam);vec3 sun=normalize(vec3(.30,.64,-.80));float diffuse=max(0.,dot(n,sun));float local=mix(.40,.53,outside)+diffuse*.42;
if(future>.5)local=mix(.16,.33,outside)+diffuse*.26;
local*=1.-storm*.5;
vec3 toP=normalize(wp-cam);float cone=smoothstep(.86,.95,dot(toP,forward));local+=flash*cone*(1./(1.+d*d*.022))*.95*(.56+.44*abs(dot(n,-toP)));
if(lit>.5){float dist=length(wp-vec3(53.3,1.55,5.7));local+=.95/(1.+dist*dist*.37);}
if(mat>5.5) color=base*1.35;else color*=local;
float atmospheric=clamp((1.-exp(-max(0.,dep-38.)*.00019)),0.,.77);
color=mix(color,fogCol,atmospheric);
gl_FragColor=vec4(pow(clamp(color,0.,1.),vec3(.86)),1.);}
`;
function initRenderer(){
 try{webgl=renderMode==='canvas'?null:canvas.getContext('webgl',{antialias:true,alpha:true,preserveDrawingBuffer:false,powerPreference:'high-performance'});if(webgl){
 let gl=webgl;function shader(type,src){let x=gl.createShader(type);gl.shaderSource(x,src);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x;}
 program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,VS));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,FS));gl.linkProgram(program);if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);buffer=gl.createBuffer();for(let x of ['p','n','c','m','dyn'])attrs[x]=gl.getAttribLocation(program,x);
 for(let x of ['cam','right','up','forward','f','asp','angle','future','flash','lit','t','storm','fogCol'])unifs[x]=gl.getUniformLocation(program,x);
 gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);renderer='WebGL';return;
 }}catch(e){console.warn('WebGL renderer unavailable',e);webgl=null;let clone=canvas.cloneNode();canvas.replaceWith(clone);window.renderCanvas=clone;}
 let cv=window.renderCanvas||canvas;g2=cv.getContext('2d',{alpha:true});if(!g2)throw Error('No supported renderer');renderer='Canvas 3D fallback';
}
function updateRenderer(){if(!webgl)return;let a=[];for(let poly of scene){for(let i=1;i<poly.p.length-1;i++){for(let k of [0,i,i+1])a.push(...poly.p[k],...poly.n,...poly.c,poly.m,poly.d);}}count=a.length/11;let gl=webgl;gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(a),gl.STATIC_DRAW);for(let [name,num,off] of [['p',3,0],['n',3,3],['c',3,6],['m',1,9],['dyn',1,10]]){if(attrs[name]>=0){gl.enableVertexAttribArray(attrs[name]);gl.vertexAttribPointer(attrs[name],num,gl.FLOAT,false,44,off*4)}}}
function basis(){let co=Math.cos(cam.yaw),si=Math.sin(cam.yaw),cp=Math.cos(cam.pitch),sp=Math.sin(cam.pitch);
 return {right:[co,0,si],up:[-si*sp,cp,co*sp],forward:[si*cp,sp,-co*cp],pos:[cam.x,cam.h+1.68+bob,cam.z]}
}
function resize(){let cv=window.renderCanvas||canvas;const pixel=Math.min(devicePixelRatio||1,webgl?1.5:1);let width=Math.max(300,Math.round(innerWidth*pixel)),height=Math.max(200,Math.round(innerHeight*pixel));if(width!==cv.width||height!==cv.height){cv.width=width;cv.height=height;if(webgl)webgl.viewport(0,0,width,height)}}
function transform(p,b){let q=sub(p,b.pos);return[dot(q,b.right),dot(q,b.up),dot(q,b.forward)]}
function wheelTransform(p,d){if(!d)return p;let co=Math.cos(wheelAngle),si=Math.sin(wheelAngle),y=p[1]-1.4,z=p[2]-7;return[p[0],y*co-z*si+1.4,y*si+z*co+7]}
function project(p,b){let [x,y,z]=transform(p,b);if(z<.03)return null;return[(.5+x/(z*1.35)*innerHeight/innerWidth)*innerWidth,(.5-y/(z*1.35))*innerHeight,z]}
function lightColor(p,n,c,m,b){let future=s.era===2280;if(m===6)return c.map(v=>clamp(v*1.3,0,1));let outside=p[2]<-.2||p[0]<0||p[0]>59.1||p[2]>38.1;let normal=dot(n,sub(b.pos,p))<0?n.map(x=>-x):n;let l=(future?(outside?.33:.17):(outside?.55:.42))+Math.max(0,dot(normal,[.28,.6,-.70]))*(future?.24:.42);let q=sub(p,b.pos),d=vlen(q);if(flash)l+=clamp((dot(unit(q),b.forward)-.86)/.09,0,1)*.92/(1+d*d*.022);if(s.lit)l+=.9/(1+vlen(sub(p,[53.3,1.55,5.7]))**2*.37);if(transition&&s.era===2060)l*=.7;let fog=clamp(1-Math.exp(-Math.max(0,d-38)*.00019),0,.77);let f=future?[.40,.41,.46]:[.67,.66,.68];return c.map((v,i)=>Math.pow(clamp(mix(v*l,f[i],fog),0,1),.85))}
function clipNear(poly){const out=[];for(let i=0;i<poly.length;i++){let p=poly[i],q=poly[(i+1)%poly.length],a=p[2]>=.08,b=q[2]>=.08;if(a)out.push(p);if(a!==b){let t=(.08-p[2])/(q[2]-p[2]);out.push(p.map((x,k)=>mix(x,q[k],t)))}}return out;}
function drawCPU(b){let cv=window.renderCanvas||canvas,ctx=g2,w=cv.width,h=cv.height;ctx.clearRect(0,0,w,h);let ar=w/h,scale=h/1.35,polys=[];
 for(let poly of scene){
 let p=poly.p.map(v=>wheelTransform(v,poly.d)),v=p.map(x=>transform(x,b));if(v.every(x=>x[2]<.08))continue;
 if(v.every(q=>q[0]>q[2]*ar)||v.every(q=>q[0]<-q[2]*ar)||v.every(q=>q[1]>q[2])||v.every(q=>q[1]<-q[2]))continue;
 let cl=clipNear(v);if(cl.length<3)continue;
 let points=cl.map(([x,y,z])=>[w/2+x*scale/z,h/2-y*scale/z]);let depth=v.reduce((n,x)=>n+x[2],0)/v.length;let avg=p.reduce((a,x)=>a.map((v,i)=>v+x[i]/p.length),[0,0,0]);let col=lightColor(avg,poly.n,poly.c,poly.m,b);
 // Conservative painter fallback; large ground faces first prevents foreground floor artifacts.
 if(poly.m===3&&avg[1]<-30)depth=1e7;
 polys.push({points,depth,col});
 }
 polys.sort((a,b)=>b.depth-a.depth);for(let p of polys){let c=p.col.map(x=>Math.floor(x*255));ctx.fillStyle='rgb('+c.join(',')+')';ctx.beginPath();ctx.moveTo(...p.points[0]);for(let q of p.points.slice(1))ctx.lineTo(...q);ctx.closePath();ctx.fill();ctx.strokeStyle=ctx.fillStyle;ctx.lineWidth=.5;ctx.stroke()}
}
function draw(){
 resize();let cv=window.renderCanvas||canvas,b=basis(),sun=project([2618,18,-9659],b);
 $('sun').style.display=sun?'block':'none';if(sun){$('sun').style.left=sun[0]+'px';$('sun').style.top=sun[1]+'px'}
 if(webgl){let g=webgl;g.clearColor(0,0,0,0);g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);g.useProgram(program);const U=(n,x)=>g.uniform1f(unifs[n],x),V=(n,x)=>g.uniform3fv(unifs[n],x);
 V('cam',b.pos);V('right',b.right);V('up',b.up);V('forward',b.forward);U('f',1.48);U('asp',cv.width/cv.height);U('angle',wheelAngle);U('future',s.era===2280?1:0);U('flash',flash?1:0);U('lit',s.lit?1:0);U('t',time);U('storm',transition?1:0);V('fogCol',s.era===2060?[.68,.64,.64]:[.40,.41,.46]);g.drawArrays(g.TRIANGLES,0,count)
 }else if(g2)drawCPU(b);
}
function getTarget(){
 const b=basis();let best=null;
 for(let t of targets){if(s.era===2280&&t.id==='guide')continue;
 let delta=sub(t.p,b.pos),d=vlen(delta);if(d>t.r)continue;
 let aim=dot(unit(delta),b.forward);if(aim<.47&&d>1.1)continue;
 let rank=d+(1-aim)*1.8;if(!best||rank<best.rank)best={...t,rank};
 }return best;
}
function mapView(){
 const ctx=$('map').getContext('2d'), w=270,h=160;ctx.clearRect(0,0,w,h);ctx.fillStyle='#10272c';ctx.fillRect(0,0,w,h);
 const pos=(x,z)=>[mix(10,260,(x+47)/129),mix(151,7,(z+12)/92)];
 ctx.strokeStyle='#718d91';ctx.lineWidth=1.6;let drawLine=(arr)=>{ctx.beginPath();arr.forEach((v,i)=>{let p=pos(v[0],v[1]);i?ctx.lineTo(...p):ctx.moveTo(...p)});ctx.stroke()};
 drawLine(roadPts);drawLine(approach);drawLine(servicePath);ctx.strokeStyle='#6ba9b0';drawLine(S.creek);
 let show=s.era===2060||s.archive;
 for(let room of L.rooms){if(!show&&!['ATRIUM','RECEPTION'].includes(room.id))continue;let [a,b,c,d]=room.rect,p=pos(a,d),q=pos(c,b);ctx.fillStyle=room.id==='ATRIUM'?'#51746b':room.id==='HYDRO_GALLERY'?'#38636b':'#34474c';ctx.fillRect(p[0],p[1],q[0]-p[0],q[1]-p[1]);ctx.strokeStyle='#9dc0b67a';ctx.strokeRect(p[0],p[1],q[0]-p[0],q[1]-p[1]);}
 ctx.fillStyle='#d3e2d5';ctx.font='9px Arial';ctx.fillText('ATRIUM',...pos(19,5));ctx.fillText('GATE',...pos(64,14));if(show)ctx.fillText('HYDRO',...pos(44,5));ctx.fillText('SEA',...pos(28,-7));ctx.fillText('CAPSULE',...pos(-42,65));
 let p=pos(cam.x,cam.z);ctx.fillStyle='#fed28c';ctx.beginPath();ctx.arc(p[0],p[1],3.7,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fed28c';ctx.beginPath();ctx.moveTo(...p);ctx.lineTo(p[0]+Math.sin(cam.yaw)*12,p[1]+Math.cos(cam.yaw)*12);ctx.stroke();
}
function updateDevices(){
 $('wrist').classList.toggle('visible',wrist);$('scanner').classList.toggle('visible',scan&&s.kit);$('held').classList.toggle('visible',s.carrying);
 $('dateText').textContent=s.era===2060?'2060 / HOPE':'2280 / LOCAL';$('batteryText').textContent=s.era===2060?'ONLINE':'FIELD 75%';
 let [title,detail]=H.goal(s);$('objective').textContent=title;$('detail').textContent=detail;mapView();
 if(scan&&s.kit){
 let cr=targets.find(t=>!s.archive&&t.id==='archive');if(cr&&(!(cam.x>18&&cam.x<43&&cam.z>0&&cam.z<14)||vlen(sub(cr.p,basis().pos))>9))cr=null;let tgt=hovered||cr;
 if(tgt){let d=vlen(sub(tgt.p,basis().pos)),signal=clamp(Math.round((100-d*9)*(.28+.72*Math.max(0,dot(unit(sub(tgt.p,basis().pos)),basis().forward)))),2,98);$('scanLabel').textContent=hovered?tgt.desc.split('·')[0].trim():'SEARCH';$('scanDetail').textContent=hovered?tgt.desc:'Sweep slowly. Direction and proximity affect signal.';$('scanSignal').textContent='SIGNAL '+signal+'% · '+(d<3?'NEAR':'REGION');
 if(!$('spectrum').children.length)for(let i=0;i<20;i++)$('spectrum').appendChild(document.createElement('i'));[...$('spectrum').children].forEach((el,j)=>el.style.height=(9+(Math.sin(time*4+j*.83)+1)*(signal*.37))+'%');
 }else{$('scanLabel').textContent='SEARCH';$('scanDetail').textContent='No readable object nearby.';$('scanSignal').textContent='NO SIGNAL'}
 }
}
function note(msg,ms=3800){$('notice').textContent=msg;$('notice').classList.add('show');let id=++noteId;setTimeout(()=>{if(id===noteId)$('notice').classList.remove('show')},ms)}
function audio(){
 if(!audioCtx)try{audioCtx=new (window.AudioContext||window.webkitAudioContext)()}catch{}
 if(audioCtx?.state==='suspended')audioCtx.resume().catch(()=>{});
}
function clickSound(kind='touch'){if(!audioCtx)return;try{let ctx=audioCtx,t=ctx.currentTime,rd=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.16),ctx.sampleRate),data=rd.getChannelData(0);for(let i=0;i<data.length;i++)data[i]=(Math.random()*2-1)*Math.pow(1-i/data.length,3);let n=ctx.createBufferSource(),f=ctx.createBiquadFilter(),gain=ctx.createGain();n.buffer=rd;f.type='lowpass';f.frequency.value=kind==='connect'?2100:kind==='operate'?450:1050;gain.gain.value=kind==='step'?.035:.09;n.connect(f).connect(gain).connect(ctx.destination);n.start(t)}catch{}}
function interact(){
 if(!started||paused||busy||transition)return;let target=getTarget();if(!target){note('Move closer to an object and look at it.');return}
 if(s.era===2280&&target.id==='archive'&&!scan){note('Use the handheld scanner (R) to identify the crystal.');return}
 let result=H.next(s,target.id);if(!result.ok){note(result.msg);return}
 audio();busy=true;$('hands').classList.add('action');clickSound(result.action);
 // short contact movement, then commit state: physics proof, not hand-rig animation.
 setTimeout(()=>{
 $('hands').classList.remove('action');
 if(result.action==='commit'){
 let finalPast=result.s;transition=true;document.body.classList.add('storm');note('“This hasn’t been made public yet. But you need to listen to me.”',4200);setTimeout(()=>{
 $('transitionText').textContent='220 YEARS LATER';$('transition').classList.add('active');
 setTimeout(()=>{s=finalPast;cam={x:-34.4,z:61.0,h:9.5,yaw:0,pitch:0};flash=false;scan=false;wrist=true;transition=false;rebuild();save();setTimeout(()=>$('transition').classList.remove('active'),700);busy=false;note('Capsule safe point. Recover the expedition kit.');},1000);
 },2300);
 }else{
 s=result.s;note(result.msg);
 if(s.era===2280&&s.kit&&target.id==='kit'){flash=true;scan=true;}
 rebuild();save();busy=false;
 if(s.lit&&target.id==='lamp'){setTimeout(()=>finish(),1300)}
 }
 },result.action==='pickup'||result.action==='place'?330:470);
}
function finish(){paused=true;document.exitPointerLock?.();$('endCopy').textContent=(s.founderGate==='closed'?'You closed the diversion in 2060. The gallery remained drier and the preserved mechanism took less work to recover.':'You left the diversion open in 2060. Centuries of water damage made the repair harder, but the same local light now works.')+' '+(s.mugFound?'You also found the mug exactly where you left it.':'The ceramic mug remains in the atrium where you placed it.');$('end').hidden=false}
function collides(x,z,h){for(let q of collisions)if(x>.20+q.a-.4&&x<q.b+.20&&z>q.l-.20&&z<q.r+.20&&q.hi>h+.28&&q.lo<h+1.6)return true;return false}
function move(dx,dz){let ox=cam.x,oz=cam.z;let can=(x,z)=>{let h=nav(x,z);if(h===null||collides(x,z,h)||Math.abs(h-cam.h)>.7)return false;cam.h=h;return true};
 if(can(ox+dx,oz))cam.x+=dx;if(can(cam.x,oz+dz))cam.z+=dz;
}
let stepTimer=0;
function tick(now){
 let dt=Math.min(.05,(now-last)/1000||.016);last=now;time+=dt;
 if(started&&!paused&&!transition){
 let mx=(keys.KeyD?1:0)-(keys.KeyA?1:0)+touch.x,mz=(keys.KeyW?1:0)-(keys.KeyS?1:0)+touch.y,mag=Math.hypot(mx,mz),speed=keys.ShiftLeft?5.4:3.3;
 if(mag>.05){mx/=Math.max(1,mag);mz/=Math.max(1,mag);let si=Math.sin(cam.yaw),co=Math.cos(cam.yaw);let oldX=cam.x,oldZ=cam.z;move((co*mx+si*mz)*speed*dt,(si*mx-co*mz)*speed*dt);
 let moved=Math.hypot(cam.x-oldX,cam.z-oldZ);bob=reducedMotion?0:Math.sin(time*9)*Math.min(.035,moved*.8);stepTimer+=moved;if(stepTimer>.92){clickSound('step');stepTimer=0}
 }else bob*=.86;
 if(keys.ArrowLeft)cam.yaw-=dt*1.7;if(keys.ArrowRight)cam.yaw+=dt*1.7;if(keys.ArrowUp)cam.pitch=clamp(cam.pitch+dt*.9,-.85,.85);if(keys.ArrowDown)cam.pitch=clamp(cam.pitch-dt*.9,-.85,.85);
 hovered=getTarget();$('context').textContent=hovered?'E · '+hovered.label:'';
 if(frame%5===0)updateDevices();
 }
 if(s.gateOpen&&(s.era===2060||s.repaired))wheelAngle+=dt*.88;
 // CPU fallback renders at half rate to preserve responsiveness.
 if(webgl||frame%2===0)draw();
 frame++;requestAnimationFrame(tick);
}
function toggleWrist(){wrist=!wrist;updateDevices();}
function toggleScan(){if(!s.kit){note(s.era===2060?'Use the reception guide in this proof.':'Recover the field kit from the capsule.');return}scan=!scan;updateDevices();}
function toggleLight(){if(s.era===2280&&!s.kit){note('Recover the field kit first.');return}flash=!flash;note(flash?'Field light on':'Field light off',1000)}
function pause(){if(!started||transition)return;paused=true;keys={};document.exitPointerLock?.();$('pause').hidden=false;save()}
function resume(){paused=false;$('pause').hidden=true;$('end').hidden=true;audio()}
function start(newRun){
 audio();if(newRun){s=H.fresh();cam={x:5,z:-6,h:0,yaw:Math.PI,pitch:0};flash=false;scan=false;}
 else{let d=readSave();if(d){s=d.s;cam=d.cam;flash=d.flash;scan=d.scan}else return start(true)}
 started=true;paused=false;wrist=true;busy=false;transition=false;$('menu').hidden=true;$('pause').hidden=true;$('end').hidden=true;rebuild();save();note(s.era===2060?'Enter the research facility. Q opens your wrist computer.':'Use the wrist computer to review your next objective.',4200)
}
$('start').onclick=()=>start(true);$('continue').onclick=()=>start(false);$('resume').onclick=resume;$('restart').onclick=()=>start(true);$('explore').onclick=resume;$('replay').onclick=()=>start(true);$('pauseButton').onclick=pause;
$('touchInteract').onclick=interact;$('touchWrist').onclick=toggleWrist;$('touchScanner').onclick=toggleScan;$('touchLight').onclick=toggleLight;
window.addEventListener('keydown',e=>{if(!started||((e.code==='Space'||e.code==='Enter')&&e.target?.closest?.('button,a')))return;if(['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();keys[e.code]=true;if(e.repeat)return;if(e.code==='Escape'){if(paused)resume();else pause()}if(paused)return;
 if(e.code==='KeyE'||e.code==='Space')interact();if(e.code==='KeyQ')toggleWrist();if(e.code==='KeyR')toggleScan();if(e.code==='KeyF')toggleLight();});
window.addEventListener('keyup',e=>{keys[e.code]=false});window.addEventListener('blur',()=>{keys={};touch={x:0,y:0}});window.addEventListener('pagehide',()=>{if(started)save()});
let drag=null;
function setupLook(el){el.addEventListener('pointerdown',e=>{if(!started||paused||e.button>0)return;drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};try{el.setPointerCapture(e.pointerId)}catch{}});
 el.addEventListener('pointermove',e=>{if(!drag||drag.id!==e.pointerId||paused)return;let dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;drag.moved=drag.moved||Math.abs(dx)+Math.abs(dy)>4;cam.yaw+=dx*.005;cam.pitch=clamp(cam.pitch-dy*.0045,-.88,.88);});
 el.addEventListener('pointerup',e=>{if(!drag||drag.id!==e.pointerId)return;let moved=drag.moved;drag=null;if(!moved&&e.pointerType==='mouse'&&el!==$('lookPad')){if(!document.pointerLockElement)el.requestPointerLock?.()?.catch?.(()=>{});else interact();}});el.addEventListener('pointercancel',()=>drag=null);
}
document.addEventListener('mousemove',e=>{if(document.pointerLockElement&&!paused){cam.yaw+=e.movementX*.00235;cam.pitch=clamp(cam.pitch-e.movementY*.00235,-.88,.88)}});
let moveId=null;const pad=$('movePad');function stick(e){let r=pad.getBoundingClientRect(),dx=e.clientX-r.left-r.width/2,dy=e.clientY-r.top-r.height/2,rad=r.width*.31,d=Math.hypot(dx,dy),k=Math.max(rad,d);touch={x:dx/k,y:-dy/k};$('stick').style.transform='translate('+touch.x*rad+'px,'+(-touch.y*rad)+'px)'}
pad.addEventListener('pointerdown',e=>{moveId=e.pointerId;pad.setPointerCapture(e.pointerId);stick(e)});pad.addEventListener('pointermove',e=>{if(e.pointerId===moveId)stick(e)});const stopPad=e=>{if(e.pointerId===moveId){moveId=null;touch={x:0,y:0};$('stick').style.transform=''}};pad.addEventListener('pointerup',stopPad);pad.addEventListener('pointercancel',stopPad);
try{initRenderer();$('renderMode').textContent=renderer;if(renderMode==='canvas'){$('renderLink').href='./index.html';$('renderLink').textContent='Use automatic renderer';}setupLook(window.renderCanvas||canvas);setupLook($('lookPad'));rebuild();requestAnimationFrame(tick);console.log('HOPE renderer:',renderer)}catch(e){$('error').hidden=false;$('error').textContent='Unable to initialize the game. '+e.message;console.error(e)}
// Pure, read-only diagnostics for QA (no gameplay bypass).
window.hopeProofStatus=()=>({renderer,frames:frame,era:s.era,objective:H.goal(s)[0],mug:s.mug,gate:s.founderGate,lit:s.lit,position:[cam.x,cam.h,cam.z],visibleTarget:hovered?.id||null,faces:scene.length});
