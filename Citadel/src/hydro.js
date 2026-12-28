// First Light route. The two optional memories never gate shelter.
export const freshHydro = () => ({memory:0,sealed:false,step:'guide',mug:'table',carrying:false,closed:false,protected:false});
export const sites = {
 caseSeal:[44,26,1.22], reader:[12,27,1.32], cabinet:[28,28,1.42],
 guide:[6,4.52,1.46], scan:[10,6,1.15], lift:[10,6,1.15], fit:[13,6,1.15],
 call:[31.3,9.3,1.2], shelter:[6,4.52,1.46], table:[36,6,1.1], shelf:[36,1.1,1.1],
 kit:[-34,59,10.55], crystal:[31.3,9.3,1.2], recover:[31.3,9.3,1.2],
 gate:[68,11,1.15], wheel:[54.35,7,1.4], drain:[54.18,5,.65],
 print:[54.4,3.5,1.1], lamp:[29.04,8.48,.5]
};
export const beats = {
 guide:['guide','Reception • Use the desk terminal. H shows the direction.','scan','Welcome back. Let’s check the exhibit before the visitors arrive.'],
 scan:['scan','Hold Use on the amber module beside the desk.','lift','Ceramic casing. One module, dry contacts. Safe to lift.'],
 lift:['lift','Lift the scanned module.','fit','Keep the brass contacts underneath. Look for the blue cradle just beyond it.'],
 fit:['fit','Seat the module in the blue cradle.','call','Good contact. Wait … the Atrium radio is ringing.'],
 call:['call','Leave by the rear door. Follow Main Spine to the Atrium radio.','shelter','Dad? The sky just lit up over the bay. Please get inside. I’ll call again.'],
 shelter:['shelter','Shelter at Reception. Optional • move the cup, close the creek gate or seal Demo Archive case 03.','kit','The signal falls silent.'],
 kit:['kit','Collect the scanner beside the capsule.','crystal','Follow the coast road to the glass doors. Look for an amber reader in the Atrium.'],
 crystal:['crystal','Hold Use to scan the Atrium console.','recover','One silica crystal. Compatible reader. No live signal.'],
 recover:['recover','Recover the crystal and read the old plan.','inspect','The old plan shows a wheel inside the gallery. We’ll have to check it ourselves.'],
 inspect:['wheel','Follow Main Spine to Micro Hydro. Inspect the wheel.','isolate','The paddle is gone. Close the upstream gate before you touch the drain.'],
 isolate:['gate','Close the upstream gate outside the creek door.','drain','The channel is draining.'],
 drain:['drain','Clear the tailrace grate south of the wheel.','print','A broken blade under the silt. The kit has enough material for one replacement.'],
 print:['print','Print a paddle at the south end of the gallery.','fitBlade','The blade is ready. Fit it to the wheel.'],
 fitBlade:['wheel','Fit the new paddle.','flow','The axle turns freely again.'],
 spare:['wheel','Fit the preserved service spare.','flow','The seal held. The spare still fits.'],
 flow:['gate','Reopen the diversion gate.','lamp','Water on the blades. Five watts. Enough for one light.'],
 lamp:['lamp','Connect the Atrium lamp by the curved desk.','done','There. Someone kept a light for us.'],
 done:['lamp','First light • 5 W local supply. Explore the campus.']
};
export function objective(h){
 if(h.step!=='done')return beats[h.step];
 return [
  ['caseSeal','Optional • Demo Archive. Recover the visitor recording from case 03.','Recover recording'],
  ['reader','AI Heritage • Match the recording to a terminal at the glass case.','Read cartridge'],
  ['cabinet','Future of Play • Reconstruct the demo on the scanner at cabinet 01.','Replay demo'],
  ['lamp','First Light • Visitor recording restored. Explore the campus.']
 ][h.memory||0];
}
export function perform(h,id) {
 if(h.step==='shelter'&&id==='caseSeal'&&!h.sealed){
   h.sealed=true;return 'Gasket seated. I scratched a little star beside her name.';
 }
 if(h.step==='done'){
   if(!objective(h)[2]||id!==objective(h)[0])return;
   h.memory=(h.memory||0)+1;
   return [
     h.sealed?'A star beside the latch. The recording is dry.':'Water got in. The picture track is gone. The input log survived.',
     'Two players. One set of controls. They took turns after every jump.',
     h.sealed?'“Dad, don’t let go yet.” The last frame holds both hands on the stick.':'The scanner draws their jumps from the log. At the last gap, both players press together.'
   ][h.memory-1];
 }
 if(h.step==='shelter' && id==='gate'){
   h.closed=!h.closed;
   return h.closed?'Diversion shut. Water bypasses the wheel.':'Diversion open. The channel fills again.';
 }
 if(h.step==='shelter' && (id==='table'||id==='shelf')){
   if(h.carrying){h.mug=id;h.carrying=false;return 'I’ll leave it here.'}
   if(id!==h.mug)return;
   h.carrying=true;return 'Set the mug on the table or the window shelf.';
 }
 const [target,,next,line]=beats[h.step];
 if(id!==target||!next)return;
 if(h.step==='shelter'){h.carrying=false;h.protected=h.closed}
 if(h.step==='inspect'&&h.protected){h.step='spare';return 'Dry housing. A spare is still clipped beneath the axle.'}
 if(h.step==='isolate')h.closed=true;
 if(h.step==='flow')h.closed=false;
 h.step=next;
 return line;
}