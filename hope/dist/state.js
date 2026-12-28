/* HOPE first-light proof: test rules only, independent of the legacy EU rule core. */
(function(G){
const fresh=()=>({version:1,era:2060,stage:'arrival',mug:'table',carrying:false,mugPlaced:false,gateOpen:true,gateVisited:false,founderGate:null,kit:false,archive:false,wheelChecked:false,cleared:false,printed:false,repaired:false,lit:false,mugFound:false});
function goal(s){
if(s.era===2060){if(s.stage==='arrival')return ['Visit reception','Meet the guide inside the west entrance.'];if(s.stage==='mug')return ['Leave your mug','Follow the terrace to the atrium. Pick up the ceramic mug; choose its table or window shelf.'];if(s.stage==='gate')return ['Inspect the hydro diversion','Follow the service walkway to the outdoor gate. Close it to protect the wheel, or leave it open.'];return ['Return to the atrium radio','Your preparations will carry forward. The solar warning is urgent.'];}
if(!s.kit)return ['Recover the expedition kit','Collect the scanner and light at the capsule.'];
if(!s.archive)return ['Locate a diagnostic crystal','Follow the road down to the terrace, then search the welcome atrium using your scanner.'];
if(!s.wheelChecked)return ['Inspect the waterwheel','Follow the signs through the main spine to MICRO HYDRO.'];
if(!s.repaired){if(s.founderGate==='closed')return ['Service the preserved wheel','Inspect the connector and fit the recovered service spare.'];if(s.gateOpen)return ['Isolate the old diversion','Close the outdoor gate before working near the damaged wheel.'];if(!s.cleared)return ['Clear the tailrace','Remove the accumulated debris from the drain in the hydro gallery.'];if(!s.printed)return ['Fabricate a replacement','Use the portable printer and its capsule reserve; no hydro power is required.'];return ['Fit the printed paddle','Install the replacement mechanical part on the wheel.'];}
if(!s.gateOpen)return ['Restore flow','Open the outdoor diversion gate.'];
if(!s.lit)return ['Connect the local light','Return to the gallery and latch the lamp cable.'];
return ['First light','Nominal 5 W local generation. The facility is no longer completely dark.'];
}
function next(s,id){
let n={...s},msg='',ok=true,action='touch';
const fail=m=>({s,msg:m,ok:false});
if(s.era===2060){switch(id){
case 'guide':if(s.stage==='arrival'){n.stage='mug';msg='Welcome to the Coastal Citadel. The atrium is yours to explore.';}else msg='Reception // local guide.';break;
case 'mug':if(s.stage==='arrival')return fail('Speak to the reception guide first.');n.carrying=true;n.mug='held';n.mugPlaced=false;action='pickup';msg='Ceramic mug. Choose a surface.';break;
case 'table':case 'shelf':if(!s.carrying)return fail('Pick up the mug first.');n.mug=id;n.carrying=false;n.mugPlaced=true;n.stage=s.gateVisited?'commit':'gate';action='place';msg='Mug placed. Its location will persist.';break;
case 'gate':if(!s.mugPlaced)return fail('Finish your tour preparation first.');n.gateOpen=!s.gateOpen;n.gateVisited=true;n.stage='commit';action='operate';msg=n.gateOpen?'Diversion OPEN. Water enters the gallery.':'Diversion CLOSED. The main creek bypasses the building.';break;
case 'radio':if(s.stage!=='commit'||s.carrying)return fail('Complete the tour and inspect the diversion first.');n.founderGate=s.gateOpen?'open':'closed';n.era=2280;n.stage='future';n.gateOpen=s.gateOpen;n.kit=false;n.archive=false;n.wheelChecked=false;n.cleared=false;n.printed=false;n.repaired=false;n.lit=false;action='commit';msg='Incoming call: return to shelter.';break;
case 'wheel':msg='Heritage demonstrator. 5 W at nominal flow.';break;
default:return fail('Not available in 2060.');
}}else{switch(id){
case 'kit':n.kit=true;action='pickup';msg='Field scanner, lamp and expedition reserve recovered.';break;
case 'archive':if(!s.kit)return fail('Recover the expedition kit first.');n.archive=true;action='pickup';msg='Legacy floor plan recovered. Find the micro-hydro gallery.';break;
case 'mug':n.mugFound=true;msg='A ceramic mug, still where it was left.';break;
case 'wheel':if(!s.archive)return fail('Recover the diagnostic crystal first.');if(!s.wheelChecked){n.wheelChecked=true;msg=s.founderGate==='closed'?'Dry, worn mechanism. Its protected spare may be usable.':'Corroded drive and missing paddle. Isolate the water first.';action='inspect';}
else if(!s.repaired){if(s.founderGate==='closed'){n.repaired=true;msg='Protected service spare fitted. Connector checked.';action='repair';}else if(s.printed&&s.cleared&&!s.gateOpen){n.repaired=true;msg='Replacement paddle installed.';action='repair';}else return fail('Isolate, clear and fabricate the missing part first.');}
else msg='Mechanical repair complete. '+(s.gateOpen?'Flow restored.':'Restore flow at the outdoor gate.');break;
case 'gate':if(!s.wheelChecked)return fail('Inspect the wheel before operating the diversion.');if(!s.gateOpen&&!s.repaired)return fail('Complete the repair before restoring flow.');n.gateOpen=!s.gateOpen;action='operate';msg=n.gateOpen?'Flow restored. Return to the local circuit.':'Flow isolated. It is safe to service the tailrace.';break;
case 'drain':if(s.founderGate==='closed')return fail('The channel is mostly clear.');if(!s.wheelChecked||s.gateOpen)return fail('Isolate the water first.');n.cleared=true;action='repair';msg='Tailrace cleared. Water can return to the creek.';break;
case 'printer':if(!s.cleared||s.gateOpen)return fail('Clear the isolated channel first.');n.printed=true;action='repair';msg='Mechanical replacement fabricated using capsule reserve.';break;
case 'lamp':if(!s.repaired||!s.gateOpen)return fail('Restore the wheel and water flow first.');n.lit=true;action='connect';msg='LOCAL FIRST LIGHT // 5 W nominal.';break;
default:return fail('No usable interaction.');
}}
return {s:n,msg,ok,action};
}
G.HopeState={fresh,goal,next};
if(typeof module!=='undefined')module.exports=G.HopeState;
})(typeof window==='undefined'?globalThis:window);
