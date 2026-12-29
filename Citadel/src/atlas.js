import {localPower,surfaceTime,SUNSET_SECONDS} from './evening.js';
// Citadel coordinates in metres. Only the engine adapter uses an L1-relative height.
export const plan=(u,v,h=0)=>[14-v,30.5-u,h];
export const local=p=>[30.5-p.y,14-p.x,p.z];
export const rooms=[
 ['reception',1,0,18,14,'Reception'],['atrium',18,0,43,14,'Atrium'],
 ['hydro',43,0,59,14,'Micro Hydro'],['heritage',1,21,20,38,'Heritage'],
 ['play',20,21,39,38,'Future of Play'],['archive',39,21,59,38,'Demo Archive'],
 ['spine',8,14,43,21,'Main spine'],['stairA',1,14,8,21,'A'],['stairB',43,14,49,21,'B'],
 ['freight',49,14,59,21,'Freight'],['terrace',-2,-10,43,0,'Terrace']
];
export const road=[[-36,59,9.5],[-27,64,9.5],[-16,48,8],[-40,42,6.6],[-42,15,4.3],[-35,-5,2.7],[-15,-10,1],[3,-9,0],[12,-9,0]];
export const zoneFor=p=>{
 const [x,y]=local(p);
 return rooms.find(([,a,b,c,d])=>x>=a&&x<=c&&y>=b&&y<=d)?.[0]||'coast';
};
export function roadPoint(u,v){
 let best={d:Infinity};
 for(let i=1;i<road.length;i++){
   const [x,y,z]=road[i-1],[a,b,c]=road[i],dx=a-x,dy=b-y;
   const k=Math.max(0,Math.min(1,((u-x)*dx+(v-y)*dy)/(dx*dx+dy*dy)));
   const d=Math.hypot(u-x-k*dx,v-y-k*dy);
   if(d<best.d)best={d,z:z+(c-z)*k,i,k};
 }
 return best;
}
export function navTarget(p,dest){
 const [x,y]=local(p),[a,b]=dest;
 if(x<0&&a>0){
   const q=roadPoint(x,y);
   return [...road[Math.min(road.length-1,q.i+(q.k>.88?1:0))],'Visitor road'];
 }
 if(y<0&&b>0){
   const door=a<18?5:21;
   return [door,Math.abs(x-door)<1?1:-1,0,'Entrance'];
 }
 if(x>59&&a<59)return [58,12,0,'Gallery'];
 if(x>43&&x<59&&y<14&&a>59)return [60,12,0,'Creek path'];
 const portal=(u,v)=>[u,v,0,'Door'];
 if(y<14&&b<14&&Math.floor(x<18?0:x<43?1:2)===Math.floor(a<18?0:a<43?1:2))return dest;
 if(y<14&&x<59)return portal(x<18?5:x<43?28:47,15);
 if(y>21&&b>21&&(x<20?0:x<39?1:2)===(a<20?0:a<39?1:2))return dest;
 if(y>21)return portal(x<20?12:x<39?28:40,20);
 if(b>21)return portal(a<20?12:a<39?28:40,22);
 if(b<14)return portal(a<18?5:a<43?28:47,13);
 return dest;
}
export function drawPlan(player,s,target,goal){
 const el=id=>document.getElementById(id),c=el('mapc'),g=c.getContext('2d');
 const [u,v]=local(player),wide=u<0||target[0]<0;
 const w=Math.round(c.clientWidth*1.5),h=Math.round(c.clientHeight*1.5);
 if(w<1||h<1)return;
 if(c.width!==w||c.height!==h){c.width=w;c.height=h}
 const z=Math.min(w/(wide?126:82),h/(wide?86:57)),X=x=>w/2+(x-(wide?13:33))*z,Y=y=>h/2-(y-(wide?27:14))*z;
 g.clearRect(0,0,w,h);g.textAlign='center';g.textBaseline='middle';
 g.font='600 '+Math.max(11,z*1.15)+'px system-ui';
 for(const [id,a,b,d,e,label] of rooms){
   g.fillStyle=id===zoneFor(player)?'#28545a':'#142a30';g.strokeStyle='#8caaa9';
   g.fillRect(X(a),Y(e),(d-a)*z,(e-b)*z);g.strokeRect(X(a),Y(e),(d-a)*z,(e-b)*z);
   g.fillStyle='#efeede';g.fillText(label,X((a+d)/2),Y((b+e)/2),(d-a)*z-6);
 }
 g.beginPath();for(const [x,y] of road)g.lineTo(X(x),Y(y));g.strokeStyle='#99ad92';g.lineWidth=2;g.stroke();
 for(const [x,y] of [[5,0],[5,14],[21,0],[28,14],[47,14],[12,21],[28,21],[40,21],[59,12]]){
  g.fillStyle='#f9dca4';g.fillRect(X(x)-4,Y(y)-3,8,6);
 }
 g.strokeStyle='#ffc15d';g.beginPath();g.arc(X(target[0]),Y(target[1]),9,0,Math.PI*2);g.stroke();
 g.save();g.translate(X(u),Y(v));g.rotate(player.yaw);g.fillStyle='#85f7ff';g.beginPath();g.moveTo(0,10);g.lineTo(-7,-8);g.lineTo(7,-8);g.fill();g.restore();
 el('mapt').textContent='CITADEL / '+s.era;
 el('maplv').textContent=wide?'VISITOR ROAD':'L1   +60 m';
 const e=s.hydro?.evening;
 if(e){
   const p=localPower(s.hydro);
   el('mapt').textContent='2280   /   '+surfaceTime(e);
   el('maplv').textContent=e.elapsed>=SUNSET_SECONDS?'NIGHT':'EVENING';
   el('mapn').textContent=goal+'  ·  Field '+Math.round(e.fieldWh)+' Wh  ·  Pod '+Math.round(e.stationWh)+' Wh  ·  Hydro '+p.gross+' W  ·  Free '+p.available+' W';
 }else el('mapn').textContent=goal;
}