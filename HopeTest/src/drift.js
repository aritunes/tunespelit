// Cross-draft in the 25 x 14 metre Welcome Atrium. A horizontal slice of
// mist is advected at 15 Hz. World heights are added in atmosphere.js.
import { DataTexture, RedFormat, LinearFilter } from 'three';
export function makeDrift(){
  const w=75,h=42,n=w*h;
  let a=new Float32Array(n),b=new Float32Array(n),dtSum=0,era=0,clock=0;
  const pixels=new Uint8Array(n), map=new DataTexture(pixels,w,h,RedFormat);
  map.minFilter=map.magFilter=LinearFilter; map.needsUpdate=true;
  const clamp=(v,l,r)=>Math.max(l,Math.min(v,r));
  function sample(x,y){
    x=clamp(x,0,w-1.0001); y=clamp(y,0,h-1.0001);
    const i=x|0,j=y|0,u=x-i,v=y-j,k=i+j*w;
    return (a[k]*(1-u)+a[k+1]*u)*(1-v)+(a[k+w]*(1-u)+a[k+w+1]*u)*v;
  }
  function update(dt,year,opening,fan){
    if(year!==era) {
      era=year;
      for(let k=0;k<n;k++)a[k]=era===2280?.26+.52*(k%w)/w:0;
      dtSum=1/15;
    }
    dtSum+=Math.min(.1,dt);
    if(dtSum<1/15||year!==2280)return;
    const d=dtSum;dtSum=0;clock+=d;
    for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++){
      const x=(i+.5)/3, y=(j+.5)/3;
      const jet=Math.exp(-Math.abs(y-2-(25-x)*.16)*.82)*opening;
      const exhaust=fan*Math.exp(-Math.abs(y-8.8)*.72)*clamp((x-8)*.16,0,1);
      const eddy=Math.sin(clock*.84+x*.72+y*.91);
      const dx=-.42-jet*2.15+exhaust*2.85+.22*eddy;
      const dy=.11+.27*Math.cos(x*.88-clock*.64)+.51*jet+.45*eddy*exhaust;
      const carried=sample(i-dx*3*d,j-dy*3*d);
      const source=(i===w-1?jet*6+.155:0)+(j>4&&j<31&&x>17?.057:.018)*(1+.63*eddy);
      b[k]=clamp(carried*(1-d*(.079+exhaust*.88))+d*source,0,1);
      pixels[k]=Math.round(255*b[k]);
    }
    [a,b]=[b,a]; map.needsUpdate=true;
  }
  return {map,update,sample};
}
