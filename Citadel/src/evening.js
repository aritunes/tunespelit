// Surface time belongs to First Light only. Ship time and campaign EU stay untouched.
export const SUNSET_SECONDS = 1200; // 20 real minutes = two hours on the ground.
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(v,hi));
const finite=(v,fallback)=>Number.isFinite(v)?v:fallback;

export function arrive(s) {
  if(s.era!==2280||!s.hydro||!s.arrived)return null;
  const h=s.hydro, saved=h.evening||{};
  h.evening={
    elapsed:Math.max(0,finite(saved.elapsed,0)),
    torch:saved.torch===true,
    fieldWh:clamp(finite(saved.fieldWh,150),0,200),
    stationWh:clamp(finite(saved.stationWh,400),0,8000)
  };
  if(!h.evening.fieldWh)h.evening.torch=false;
  // A v0.14 save at "done" has already connected the independent desk circuit.
  s.atriumLit=h.step==='done';
  return h.evening;
}
export function darkening(e){
  if(!e)return 0;
  const t=clamp(e.elapsed/SUNSET_SECONDS,0,1);
  return t*t*(3-2*t);
}
export function surfaceTime(e){
  const m=Math.floor(e.elapsed*120/SUNSET_SECONDS);
  return 'T+'+Math.floor(m/60)+'h '+String(m%60).padStart(2,'0')+'m';
}
export function advanceEvening(e,dt,paused=false){
  if(!e||paused||!Number.isFinite(dt)||dt<=0)return;
  e.elapsed+=dt;
  // Provisional 3 W torch draw. The capsule reserve cannot be spent by the torch.
  if(e.torch){
    e.fieldWh=Math.max(0,e.fieldWh-dt*3*(7200/SUNSET_SECONDS)/3600);
    if(!e.fieldWh)e.torch=false;
  }
}
export function localPower(h){
  const generating=!h.closed&&(h.step==='lamp'||h.step==='done');
  return {gross:generating?5:0, available:generating?(h.step==='done'?3:4):0,
          connected:generating&&h.step==='done'};
}
export function torchHint(device){
  return device==='touch'?'Tap Torch':device==='pad'?'Y · Torch':'F · Torch';
}
