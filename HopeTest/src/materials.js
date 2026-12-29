// One surface shader for the whole building. Ageing is a LAYER over the same
// geometry (uAge, uDamp), which is how the two eras stay one place.
// Light comes from three places: the sun and a few live lamps, drawn as they fall; and
// everything that has bounced, which was worked out beforehand (art/bake.py) into six
// grey sheets, one for each kind of light, and is tinted here by whatever is lit now.
import * as THREE from 'three';

export const shared = {
  uAtrium: {value:new THREE.Vector4()}, // sun, restored light, rainfall storage, Blackout progress
  uTracks: {value:[new THREE.Vector4(),new THREE.Vector4(),new THREE.Vector4(),new THREE.Vector4()]},
  uWake: { value: Array.from({length:5},()=>new THREE.Vector4(0,0,-10,0)) },
  uAO: { value: null }, uAOOn: { value: 0 }, uAOSize: { value: new THREE.Vector2(2, 2) }, uNoise: { value: null }, uTime: { value: 0 },
  uMirror: { value: null }, uMirrorOn: { value: 0 }, uSunDir: { value: new THREE.Vector3(1, 0, 0) }, uSunCol: { value: new THREE.Color(0) }, uHaze: { value: 0 }, uRes: { value: new THREE.Vector2(1, 1) },
  uCut: { value: new THREE.Vector4(19, 30, -14, -8) }, uCutY: { value: new THREE.Vector2(-15.4, -10.9) },
  uSky: { value: null }, uFogN: { value: 0 }, uMossC: { value: null }, uMossN: { value: null }, uLitC: { value: null }, uLMA: { value: null }, uLMB: { value: null }, uLMOn: { value: 0 }, uCheap: { value: 0 }, uRain: { value: 0 }, uMist: { value: 0 }, uLit: { value: Array.from({ length: 36 }, () => new THREE.Color(0)) },
};
// how bright each of the six baked lights is now, per part of the building: sky, sun, then four sets of lamps
// six kinds of light for each of six places (L1, B1, B2, the stairs and lift, outside, the ship): sky, sun, four sets of lamps
export const PLACES = { L1: 0, B1: 1, B2: 2, stairA: 3, stairB: 3, lift: 3, ext: 4, ship: 5, pod: 5 };

export const FN = /* glsl */`
  uniform vec4 uAtrium, uTracks[4], uWake[5]; uniform sampler2D uAO; uniform float uAOOn; uniform vec2 uAOSize; uniform sampler2D uNoise, uSky, uMirror, uMossC, uMossN, uLitC, uLMA, uLMB; uniform vec3 uSunDir, uSunCol, uLit[36]; uniform float uMist, uHaze, uFogN, uTime, uAge, uDamp, uAgeK, uMossK, uMirrorK, uMirrorOn, uLMOn, uWear, uCheap, uRain; uniform vec2 uRes, uCutY; uniform vec4 uCut;
  vec3 atriumTrace(vec3 p){
    vec2 texel=1./vec2(textureSize(uLMA,0));
    vec2 uv=clamp(vec2(p.x/25.,1.+p.z/14.)*vec2(800.,448.),vec2(.5),vec2(799.5,447.5))*texel;
    return vec3(texture2D(uLMA,uv).a,texture2D(uLMA,uv+vec2(800.*texel.x,0.)).a,texture2D(uLMB,uv).a);
  }
  varying vec3 vMin3, vMax3, vWP, vWN; varying vec4 vE; varying vec3 vLM; float gAO, gWet, gMoss, gRough, gLit; vec3 gN;
  // two directions along the surface in which u and v grow, from how they change across the screen
  mat3 frameOf(vec3 N, vec3 p, vec2 uv) { vec3 px = dFdx(p), py = dFdy(p); vec2 ux = dFdx(uv), uy = dFdy(uv); vec3 a = cross(py, N), b = cross(N, px); vec3 T = a * ux.x + b * uy.x, B = a * ux.y + b * uy.y; float k = inversesqrt(max(max(dot(T, T), dot(B, B)), 1e-20)); return mat3(T * k, B * k, N); }
  vec3 unpackN(vec2 e, float k) { vec2 q = (e * 2. - 1.) * k; return vec3(q, sqrt(max(.05, 1. - dot(q, q)))); }
  // the half-size shade under this pixel, taken only from neighbours that lie at its own distance
  float shade(float z) { if (uAOOn < .5) return 1.; vec2 p = gl_FragCoord.xy / uRes * uAOSize - .5, f = fract(p); ivec2 b = ivec2(floor(p)), hi = ivec2(uAOSize) - 1; float s = 0., w = 1e-4; for (int i = 0; i < 4; i++) { ivec2 o = ivec2(i & 1, i >> 1); vec2 t = texelFetch(uAO, clamp(b + o, ivec2(0), hi), 0).xy; float g = (o.x == 1 ? f.x : 1. - f.x) * (o.y == 1 ? f.y : 1. - f.y) + .01; g *= exp(-abs(t.y - z) / (.02 * z + .02)); s += t.x * g; w += g; } return mix(1., s / w, min(1., w * 40.)); }
  // a pale thing in a corner lights its own corner: its shade is never as deep as a black one's
  vec3 bounce(float a, vec3 c) { vec3 x = 2.0404 * c - .3324, y = -4.7951 * c + .6417, z = 2.7552 * c + .6903; return max(vec3(a), ((a * x + y) * a + z) * a); }`;

// a fitting is a metre long, so what stands right beside it is not a hundred times brighter than what does not
for (const c of ['lights_pars_begin']) THREE.ShaderChunk[c] = THREE.ShaderChunk[c].replace('max( pow( lightDistance, decayExponent ), 0.01 )', '( pow( lightDistance, decayExponent ) + 0.9 )');
export function surfaceMaterial(S, { tint = 0xffffff, rough = 1, metal = 0, normal = 1, mirror = 0, age = 1, moss = 1, terrain = false, rocky = false, wear = 0, wearC = 0x9a9892, grey = 0, side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshStandardMaterial({ map: S?.map || null, normalMap: S?.normal || null, color: tint, roughness: rough, metalness: metal, vertexColors: true, side });
  m.envMapIntensity = 0.6;
  const u = m.userData.u = { uAge: { value: 0 }, uDamp: { value: 0 }, uAgeK: { value: age }, uMossK: { value: moss }, uMirrorK: { value: mirror }, uNK: { value: normal }, uWear: { value: wear }, uWearC: { value: new THREE.Color(wearC) }, uGrey: { value: grey } };
  const T = S?.more || {}; if (rocky || terrain) Object.assign(u, { uForC: { value: T.forest.map }, uForN: { value: T.forest.normal }, uGraC: { value: T.gravel.map }, uGraN: { value: T.gravel.normal } });
  m.defines = { ...(mirror ? { MIRROR: 1 } : {}), ...(terrain ? { TERRAIN: 1 } : {}), ...(rocky || terrain ? { ROCKY: 1 } : {}), ...(S ? { TEXROUGH: 1 } : {}) };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u, shared);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 aMin; attribute vec3 aMax; attribute vec4 aE; attribute vec3 aLM; varying vec3 vMin3, vMax3, vWP, vWN; varying vec4 vE; varying vec3 vLM;`)
      .replace('#include <project_vertex>', `#include <project_vertex>
      vWP = (modelMatrix * vec4(transformed, 1.)).xyz; vWN = normalize(mat3(modelMatrix) * objectNormal); vMin3 = aMin; vMax3 = aMax; vE = aE; vLM = aLM;`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      ${FN} uniform float uNK, uGrey; uniform vec3 uWearC;
      #ifdef ROCKY
        uniform sampler2D uForC, uForN, uGraC, uGraN;
      #endif`)
      .replace('#include <map_fragment>', `
      #ifdef ROCKY
        if (vWP.y < -60.15 + (texture2D(uNoise, vWP.xz * .06).g - .5) * 1.1) discard;
      #endif
      #ifdef TERRAIN
        if (vWP.x > uCut.x && vWP.x < uCut.y && vWP.z > uCut.z && vWP.z < uCut.w && vWP.y > uCutY.x && vWP.y < uCutY.y) discard;
      #endif
      vec3 N0 = normalize(vNormal) * (gl_FrontFacing ? 1. : -1.), P0 = -vViewPosition, WN = normalize(vWN); gN = N0; gRough = roughness; float texRough = 1.;
      vec3 an = abs(WN); vec2 wuv = an.y > .6 ? vWP.xz : (an.x > an.z ? vWP.zy : vWP.xy);
      vec4 n1 = texture2D(uNoise, wuv * .043), n2 = texture2D(uNoise, wuv * .21 + .37); { float wk = smoothstep(.36, .64, an.x / max(an.x + an.z, 1e-4)); if (an.y <= .6 && wk > .001 && wk < .999) { n1 = mix(texture2D(uNoise, vWP.xy * .043), texture2D(uNoise, vWP.zy * .043), wk); n2 = mix(texture2D(uNoise, vWP.xy * .21 + .37), texture2D(uNoise, vWP.zy * .21 + .37), wk); } } float fine = texture2D(uNoise, wuv * 1.37).g, up = smoothstep(.35, .8, WN.y), cav = 1.;
      #ifdef ROCKY
        // stone from three sides at once, so no slope is ever stretched
        vec3 tw = pow(an, vec3(5.)); tw /= tw.x + tw.y + tw.z; vec3 rp = vWP / 5.; vec3 cr = vec3(0.), nr = vec3(0.); float rr = 0.; mat3 V3 = mat3(viewMatrix); vec3 sg = sign(WN);
        if (tw.x > .02) { vec2 q = vec2(rp.z, rp.y); vec4 a = texture2D(normalMap, q); vec2 e = (a.xy * 2. - 1.); cr += texture2D(map, q).rgb * tw.x; nr += vec3(0., e.y, e.x) * tw.x; rr += a.z * tw.x; }
        if (tw.y > .02) { vec2 q = vec2(rp.x, rp.z) + .37; vec4 a = texture2D(normalMap, q); vec2 e = (a.xy * 2. - 1.); cr += texture2D(map, q).rgb * tw.y; nr += vec3(e.x, 0., e.y) * tw.y; rr += a.z * tw.y; }
        if (tw.z > .02) { vec2 q = vec2(rp.x, rp.y) + .71; vec4 a = texture2D(normalMap, q); vec2 e = (a.xy * 2. - 1.); cr += texture2D(map, q).rgb * tw.z; nr += vec3(e.x, e.y, 0.) * tw.z; rr += a.z * tw.z; }
        cr *= .82 + .36 * n1.r; vec3 wn = normalize(WN + nr * uNK); float hR = dot(cr, vec3(.4)) + (n2.r - .5) * .5;
        // moss sits where rain does; needles and earth where the ground is nearly flat
        vec2 gu = vWP.xz; vec3 mc = texture2D(uMossC, gu / .9).rgb * mix(vec3(.85, .92, .75), vec3(1.25, 1.15, .72), n1.b); vec2 mn = texture2D(uMossN, gu / .9).xy * 2. - 1.;
        float mk = smoothstep(.42, .62, WN.y * .55 + n2.g * .34 + n1.b * .34 + (fine - .5) * .22 - hR * .22 - .13) * uMossK * smoothstep(-58.5, -50., vWP.y);
        vec3 col = mix(cr, mc, mk); wn = normalize(mix(wn, WN + vec3(mn.x, 0., -mn.y) * .8, mk)); rr = mix(rr, .95, mk);
        #ifdef TERRAIN
          vec4 fcn = texture2D(uForN, gu / 2.4); vec3 fc = texture2D(uForC, gu / 2.4).rgb; { float pale = smoothstep(.10, .26, min(fc.r, min(fc.g, fc.b))); fc = mix(fc, vec3(.105, .092, .070) * (.6 + fc.g), pale * .88); } fc *= (.8 + .45 * n1.g); vec3 gc = texture2D(uGraC, gu / 1.8).rgb; vec4 gcn = texture2D(uGraN, gu / 1.8); { vec2 g2 = mat2(.8, .6, -.6, .8) * gu / .74; float sm = smoothstep(.40, .56, n2.a * .5 + n1.r * .5); gc = mix(gc, texture2D(uGraC, g2).rgb * .92, sm); gcn = mix(gcn, texture2D(uGraN, g2), sm * .8); } gc = min(gc, vec3(.30, .29, .27)); gc *= .70 + .75 * smoothstep(.25, .72, n1.a * .6 + n2.r * .4);
          float far = smoothstep(18., 90., length(vViewPosition)); float crowns = texture2D(uNoise, gu * .115 + .2).g * .55 + texture2D(uNoise, gu * .31).r * .45; fc = mix(fc, vec3(.020, .032, .013) * (.25 + 1.7 * smoothstep(.30, .68, crowns)) * mix(vec3(.85, 1., .9), vec3(1.5, 1.15, .75), smoothstep(.45, .7, n1.b)), far * .9);
          float path = vColor.r, soil = smoothstep(.70, .86, WN.y + (n2.b - .5) * .16 + (fine - .5) * .06) * smoothstep(-57., -46., vWP.y + n1.r * 8.);
          float fk = smoothstep(.0, .25, soil - hR * .30 - mk * .35 * (1. - far)); col = mix(col, fc, fk); wn = normalize(mix(wn, WN + vec3(fcn.x * 2. - 1., 0., 1. - fcn.y * 2.) * .9 * (1. - far * .6), fk)); rr = mix(rr, .95, fk);
          float pk = smoothstep(.25, .75, path + (n2.g - .5) * .5 + (dot(gc, vec3(.33)) - .3) * .9); col = mix(col, mix(gc * .70, fc * .85, smoothstep(.30, .50, n1.b * .55 + n2.b * .35 + (fine - .5) * .25 + (1. - path) * .3)), pk); wn = normalize(mix(wn, WN + vec3(gcn.x * 2. - 1., 0., 1. - gcn.y * 2.) * .9, pk));
          { float gp = smoothstep(.50, .62, texture2D(uNoise, gu * .075 + .13).g * .62 + texture2D(uNoise, gu * .33 + .5).r * .30 + (fine - .5) * .22 + (dot(gc, vec3(.33)) - .15) * -.25) * pk * (1. - far) * smoothstep(-57., -52., vWP.y); col = mix(col * (1. + .30 * pk * (1. - far)), mc * vec3(.95, .92, .80), gp * .88); wn = normalize(mix(wn, WN + vec3(mn.x, 0., -mn.y) * .9, gp)); rr = mix(rr, .95, gp); }
          // the cliffs from a distance: beds of rock, upright cracks, and green wherever a ledge holds soil
          float cl = far * smoothstep(.82, .60, WN.y + (n2.r - .5) * .16); if (cl > .01) { float sx = vWP.x * .8 + vWP.z * .6, tx = vWP.z * .8 - vWP.x * .6, wq = texture2D(uNoise, vec2(sx * .011, vWP.y * .017)).g, st = texture2D(uNoise, vec2((vWP.y + wq * 11.) * .10, sx * .004)).r, cv = texture2D(uNoise, vec2(tx * .040 + wq * .5, vWP.y * .009 + .3)).b, c2 = texture2D(uNoise, vec2(tx * .17, vWP.y * .06 + sx * .03)).g;
            vec3 cc = vec3(.118, .108, .097) * (.30 + .95 * smoothstep(.30, .66, st)) * (.38 + .80 * smoothstep(.30, .52, cv)) * (.55 + .9 * c2); float gr = smoothstep(.50, .60, texture2D(uNoise, gu * .046 + vWP.y * .012).g * .50 + st * .22 + c2 * .34 + (WN.y - .45) * .35 + .035); cc = mix(cc, vec3(.034, .046, .019) * (.45 + 1.2 * c2), gr * .9); col = mix(col, cc, cl * .94); wn = normalize(mix(wn, WN + vec3(cv - .5, (st - .5) * 1.4, c2 - .5) * .9, cl)); }
          // rain that has nowhere to go: the path is worn hollow, and holds it
          float pudH = texture2D(uNoise, gu * .118 + .61).b * .60 + texture2D(uNoise, gu * .31).g * .22 + n2.b * .16 - path * .06 + (dot(gc, vec3(.33)) - .15) * .10, pudF = smoothstep(.955, .985, WN.y) * smoothstep(.30, .44, uMist) * smoothstep(-57., -52., vWP.y) * (1. - far); float pud = smoothstep(.300, .268, pudH) * pudF, dmp = smoothstep(.42, .285, pudH) * pudF; col *= 1. - .60 * dmp; col *= 1. - .5 * pud; rr = mix(rr, .62, dmp * .7); rr = mix(rr, .05, pud); mk *= 1. - pud; wn = normalize(mix(wn, WN + vec3(texture2D(uNoise, gu * .6 + uTime * .010).rg - .5, 0.).xzy * .035, pud));
          float shore = smoothstep(-50., -56.5, vWP.y + n1.g * 6.), tide = smoothstep(-57.6, -58.8, vWP.y + n2.g * 1.2); vec3 stone = cr * mix(.55, 1.15, smoothstep(.35, .65, texture2D(uNoise, gu * .055 + vWP.y * .02).g)) * (.55 + .9 * n2.r); col = mix(col, stone * vec3(.60, .57, .54), shore); col *= 1. - .62 * tide; rr = mix(rr, mix(.35, .85, far), shore); col *= 1. - uRain * .30; rr = mix(rr, rr * .55, uRain); diffuseColor.rgb = col * diffuseColor.rgb;
        #else
          col *= 1. - .6 * smoothstep(-57.4, -58.8, vWP.y + n2.g * 1.2) ; diffuseColor.rgb *= col * mix(.75, 1.05, smoothstep(-.6, .5, WN.y));
        #endif
        gRough = rr; gN = normalize((viewMatrix * vec4(wn, 0.)).xyz); gMoss = mk;
      #else
        #ifdef USE_MAP
          vec4 tx = texture2D(map, vMapUv); diffuseColor.rgb *= tx.rgb;
          vec4 tn = texture2D(normalMap, vMapUv); texRough = tn.z; cav = clamp(dot(tx.rgb, vec3(.33)) * 1.6, 0., 1.);
          mat3 F = frameOf(N0, P0, vMapUv); gN = normalize(F * unpackN(tn.xy, uNK));
          diffuseColor.rgb *= .90 + .22 * n1.b;
          if (uCheap < .5) { float nd = smoothstep(3.2, .5, length(vViewPosition)) * smoothstep(.30, .62, tn.z); if (nd > .004) { vec2 gw = wuv * 5.3; vec3 ga = texture2D(uNoise, gw).rgb, gb = texture2D(uNoise, gw * 4.1 + .3).rgb; float gr = (ga.g - .5) * .5 + (gb.r - .5); diffuseColor.rgb *= 1. + gr * .30 * nd; texRough *= 1. + (gb.g - .5) * .25 * nd; vec2 gx = vec2(ga.b - .5, ga.r - .5) * .16 + vec2(gb.b - .5, gb.g - .5) * .22; gN = normalize(gN + mat3(viewMatrix) * (an.y > .6 ? vec3(gx.x, 0., gx.y) : an.x > an.z ? vec3(0., gx.y, gx.x) : vec3(gx, 0.)) * nd); } }
        #endif
        gRough *= texRough; gMoss = 0.;
      #endif
      // every edge is eased by a few millimetres, and catches the light: that, more than anything, is what says "made"
      vec2 ed = vE.zw - abs(vE.xy); float px = max(fwidth(vE.x), fwidth(vE.y)), bw = max(.0055 + .004 * fine, px * .9); vec2 bk = smoothstep(vec2(bw), vec2(0.), ed) * step(bw * 2.2, vE.zw) * min(1., .012 / px);
      if (bk.x + bk.y > .001) { mat3 E = frameOf(N0, P0, vE.xy); gN = normalize(gN + (E[0] * bk.x * sign(vE.x) + E[1] * bk.y * sign(vE.y)) * .95); }
      float edge = min(ed.x, ed.y), age = uAge * uAgeK, wearK = uWear * smoothstep(.022, .0, edge - (n2.g - .42) * .06 * (.4 + age) - (fine - .5) * .02) * step(.03, min(vE.z, vE.w) + .02);
      diffuseColor.rgb = mix(diffuseColor.rgb, uWearC, wearK * (.35 + .5 * age)); 
      // analytic occlusion: every room knows its own corners
      vec3 dEdge = min(vWP - vMin3, vMax3 - vWP);
      vec3 occ = 1. - .5 * exp(-max(dEdge, 0.) / .45) * (1. - an);
      float hall = step(.03,vWP.x)*step(vWP.x,25.12)*step(-14.05,vWP.z)*step(vWP.z,.02)*step(-.06,vWP.y)*step(vWP.y,8.05);
      float paving = hall*up*step(vWP.y,.045);
      float terraceSeam=0., stoneRelief=0., dripMask=0.;
      vec2 tiles = vWP.xz;
      vec2 tileID=floor(tiles);
      vec2 bevel=abs(fract(tiles+.5)-.5);
      vec2 aa=clamp(fwidth(tiles),vec2(.0001),vec2(.05));
      gAO = occ.x * occ.y * occ.z; bool lm = uLMOn > .5 && vLM.x > 0.;
      #ifndef ROCKY
        float lowWall = (1. - up) * exp(-max(vWP.y - vMin3.y, 0.) / 1.1);
        float streak = smoothstep(.42, .8, texture2D(uNoise, vec2(wuv.x * .16, wuv.y * .013)).a * .75 + n2.r * .3) * (1. - an.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dot(diffuseColor.rgb, vec3(.35, .5, .15))) * vec3(1.02, .93, .80) * .82, age * uGrey * (.7 + .5 * n1.g));
        float grime = clamp(streak * .9 + (n1.r - .35) * .9 + lowWall * .5 + (1. - gAO) * .8, 0., 1.);
        diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * mix(vec3(.66, .60, .50), vec3(.26, .27, .21), n2.b), age * grime * .85);
        // Water follows the vertical grain below the broken glazing. The salt tide
        // line and the black damp band have different roughness and normal response.
        if (hall>.5 && age>.25 && up<.2 && uCheap<.5) {
          vec3 mineral=texture2D(uNoise,wuv*vec2(1.43,.107)).rgb;
          float rivulet=smoothstep(.48,.73,mineral.r*.62+mineral.g*.38+(n1.g-.5)*.42);
          float base=1.-smoothstep(.0,.51,vWP.y+(mineral.b-.5)*.42);
          float salt=1.-smoothstep(.008,.04,abs(vWP.y-.205-(mineral.b-.5)*.24));
          float crust=smoothstep(.41,.70,fine+.25*(n2.r-.45));
          diffuseColor.rgb*=1.-.49*rivulet-.2*base;
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.118,.135,.041)*(.4+fine),base*crust*.78);
          diffuseColor.rgb+=vec3(.16,.131,.084)*(.55*salt+.21*rivulet)*crust;
          // In-situ concrete, form ties and water leaching down the panel joints.
          if(uAtrium.w>.5 && (vWP.x<.24 || (vWP.z< -9.35 && vWP.z> -11.12 && vWP.y<1.13) || (vWP.x<12.5&&vWP.x>9.&&vWP.z< -8.7))){
            vec2 wall=vec2(dot(vWP.xz,vec2(.877,.48)),vWP.y);
            if(vWP.x<.24)wall.x=-vWP.z;
            float size=max(.0004,fwidth(wall.y)+fwidth(wall.x));
            vec2 cell=fract(wall/vec2(1.48,.89)+.272)-.5;
            vec2 offset=(abs(cell)-vec2(.381,.339))*vec2(1.48,.89);
            float joint=.5-max(abs(cell.x),abs(cell.y));
            float tie=length(offset);
            vec3 grain=texture2D(uNoise,wall*2.7).rgb;
            float panel=1.-smoothstep(.001,.004+size,joint);
            float pocket=1.-smoothstep(.011,.018+size,tie);
            float lip=1.-smoothstep(.002,.006+size,abs(tie-.02));
            float bloom=smoothstep(.35,.68,mineral.g*.72+grain.b*.35);
            float run=(1.-smoothstep(.009,.058,abs(offset.x)+.026*(grain.r-.5)))*step(.0,offset.y*sign(cell.y))*bloom;
            float groove=1.-smoothstep(.004,.072,joint);
            diffuseColor.rgb*=1.-.49*panel-.48*pocket-.17*groove;
            diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.118,.046,.023),run*.62);
            diffuseColor.rgb+=vec3(.12,.10,.079)*(lip+groove*.4)*crust;
            gRough=mix(gRough,.29,min(1.,bloom*.51+run*.48));
            gN=normalize(gN+mat3(viewMatrix)*vec3(grain.r-.5,grain.g-.5,grain.b-.5)*(.18+.21*panel));
          }
          gRough=mix(gRough,.27,rivulet*.83*uRain);
          gN=normalize(gN+mat3(viewMatrix)*vec3(mineral.g-.5,0.,mineral.b-.5)*.23*(crust+base));
        }
        // leaves and dirt blow into the corners
        if (uCheap < .5) { float lit = age * up * uDamp * uMossK * smoothstep(.50, .74, n1.a * .35 + n2.g * .30 + (1. - gAO) * .55 + n1.r * .28); vec3 lc = texture2D(uLitC, wuv / 1.6).rgb; lit *= smoothstep(.10, .22, dot(lc, vec3(.33)) + (lit - .5) * .5);
        diffuseColor.rgb = mix(diffuseColor.rgb, lc * .8, lit); gRough = mix(gRough, .9, lit);
        // moss: thick in the damp corners, thin and dark at its margin, with its own small forest of a surface
        float mw = n1.g * .30 + n1.b * .48 + n2.r * .26 + (fine - .5) * .30 + up * .06 + lowWall * .24 + (1. - gAO) * .28 - (cav - .6) * .10; vec3 mT = texture2D(uMossC, wuv / .9).rgb; mw += (dot(mT, vec3(.33)) - .13) * .55;
        gMoss = age * uDamp * uMossK * smoothstep(.565, .625, mw); float rim = smoothstep(.50, .57, mw) * age * uDamp * uMossK;
        gWet = up * uDamp * age * smoothstep(.40, .34, n1.b * .75 + n2.b * .25) * .8;
        #ifdef MIRROR
          gWet = up * uDamp * age * smoothstep(.505 + uRain * .06, .470 + uRain * .06, n1.b * .8 + n2.b * .2 + (fine - .5) * .015); if (paving>.5) {
            // Mortar sits below the tile crests. Drains cut a shallow fall into the slab.
            vec2 distanceToGrout=smoothstep(vec2(.003),vec2(.008)+aa,bevel);
            terraceSeam=1.-min(distanceToGrout.x,distanceToGrout.y);
            float slabHash=fract(52.982*fract(dot(tileID,vec2(.06711056,.00583715))));
            vec2 hair=texture2D(uNoise,vWP.xz*vec2(1.26,.55)).gb;
            float crack=1.-smoothstep(0.,.004+aa.x*.55,abs(fract(tiles.x+tiles.y*.33+hair.g*.15)-.5));
            crack*=age*smoothstep(.49,.69,n2.r)*smoothstep(.2,.45,hair.x);
            stoneRelief=(mix(.17,.61,age)*terraceSeam+.68*crack);
            diffuseColor.rgb*=mix(.9,1.14,slabHash)*(1.-stoneRelief);
            vec2 lips=(1.-distanceToGrout)*sign(fract(tiles+.5)-.5);
            gN=normalize(gN+mat3(viewMatrix)*vec3(lips.x,0.,lips.y)*.27);
            vec2 roofID=floor(vWP.xz*vec2(.64,.57));
            float roof=step(.30,fract(sin(dot(roofID,vec2(12.9,78.2)))*4375.5));
            dripMask=roof*step(-10.7,vWP.z)*(1.-step(14.4,vWP.x)*step(vWP.x,19.)*step(vWP.z,-10.2));
            float toDrain=min(length(vWP.xz-vec2(13.45,-3.5)),length(vWP.xz-vec2(21.45,-6.5)));
            float fall=1.-smoothstep(.12,1.8,toDrain);
            float pit=.35*n1.b+.31*n2.b+.15*hair.r+.19*slabHash;
            float level=.438+.024*step(.5,uAtrium.w)+uAtrium.z*(.066+.032*dripMask)-.128*fall+.022*sin(tiles.x*1.52+tiles.y*.45);
            gWet=age*uDamp*(1.-smoothstep(level-.026,level+.022,pit+(fine-.5)*.082))*(1.-terraceSeam*.72);
          }
          gMoss *= 1. - gWet;
        #endif
        #ifdef MIRROR
          { float mud = age * uDamp * (.55 + .45 * smoothstep(.35, .7, n1.a * .5 + n2.g * .5)); diffuseColor.rgb *= mix(vec3(1.), vec3(.50, .46, .38), mud); }
        #endif
        gWet *= 1. - gMoss; diffuseColor.rgb *= 1. - rim * .45 * (1. - gMoss);
        if (gMoss > .003) { vec2 mn = texture2D(uMossN, wuv / .9).xy * 2. - 1.; vec3 mc = mT * mix(vec3(.75, .80, .62), vec3(1.35, 1.22, .70), clamp(n2.g * 1.2 + (fine - .5), 0., 1.)); diffuseColor.rgb = mix(diffuseColor.rgb, mc, gMoss); mat3 M = frameOf(N0, P0, wuv); gN = normalize(mix(gN, M * vec3(mn * .9, .75), gMoss)); }
        } diffuseColor.rgb *= mix(vec3(1.), vec3(.30, .32, .27), gWet); float damp = up * uDamp * age * smoothstep(.60, .505, n1.b * .8 + n2.b * .2 + (fine - .5) * .05) * (1. - gMoss); diffuseColor.rgb *= 1. - .52 * damp * (1. - gWet);
        gN = normalize(mix(gN, N0, gWet*.91)); gRough = mix(gRough, .92, max(gMoss, age * .55 * (1. - damp))); gRough = mix(gRough, .05, gWet);
      #endif`)
      .replace('#include <color_fragment>', `
      #ifndef TERRAIN
        #include <color_fragment>
      #endif`)
      .replace('#include <lights_fragment_begin>', THREE.ShaderChunk.lights_fragment_begin.replace('#if ( NUM_SPOT_LIGHTS > 0 )', '  if (lm) { reflectedLight.directDiffuse = vec3(0.); reflectedLight.directSpecular *= .7; } reflectedLight.directSpecular *= 1. - gWet; /* fill lights leave no glint on water */\n#if ( NUM_SPOT_LIGHTS > 0 )') + '\nreflectedLight.directSpecular *= 1. - gWet * min(1., uRain * 1.5);\n{ vec3 ds = reflectedLight.directSpecular; reflectedLight.directSpecular = ds / (1. + max(ds.r, max(ds.g, ds.b)) * .25); }\n')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = clamp(gRough, .045, 1.);')
      .replace('#include <metalnessmap_fragment>', 'float metalnessFactor = metalness * (1. - gMoss) * (1. - wearK * .0);')
      .replace('#include <normal_fragment_maps>', 'normal = gN;')
      .replace('#include <aomap_fragment>', `#include <aomap_fragment>
      reflectedLight.directSpecular *= 1. / (1. + reflectedLight.directSpecular * 1.5);
      if (lm) { vec3 a = texture2D(uLMA, vLM.xy).rgb, b = texture2D(uLMB, vLM.xy).rgb; a *= a; b *= b; int z = int(vLM.z + .5) * 6; vec3 ir = uLit[z] * a.r + uLit[z + 1] * a.g + uLit[z + 2] * a.b + uLit[z + 3] * b.r + uLit[z + 4] * b.g + uLit[z + 5] * b.b;
        // the sheets know how much light arrives, not from where: let the small relief lean toward the room
        float lean = .72 + .28 * clamp(dot(gN, N0), 0., 1.) + .0; reflectedLight.indirectDiffuse = ir * 4. * lean * lean * BRDF_Lambert(diffuseColor.rgb * (1. - metalnessFactor)); gLit = dot(ir, vec3(.3, .5, .2)) * 4.; reflectedLight.indirectSpecular *= mix(1., smoothstep(.0, .55, a.r * 3. + .10), .85) * (.25 + .75 * gAO);
        reflectedLight.indirectSpecular *= 1. - gWet * .92; ir *= 1. - gWet * .5;
        reflectedLight.indirectSpecular += ir * .25 * mix(vec3(.04), diffuseColor.rgb, metalnessFactor) * (1. - roughnessFactor * .6); }
      else { reflectedLight.indirectDiffuse *= gAO * gAO; reflectedLight.indirectSpecular *= gAO; reflectedLight.directDiffuse *= mix(1., gAO, .55); }
      #ifndef ROCKY
        { float sh = shade(vViewPosition.z); vec3 b3 = bounce(sh, diffuseColor.rgb); reflectedLight.indirectDiffuse *= b3; reflectedLight.indirectSpecular *= mix(1., sh, .8); }
      #endif`)
      .replace('#include <opaque_fragment>', `
      // Project the east facade along the actual sun vector. Broad penumbrae
      // grow with distance from the glass. The existing atlas supplies bounce.
      if (hall>.5) {
        float run=max(0.,24.89-vWP.x);
        vec2 face = vec2(-vWP.z,vWP.y)+run*vec2(-uSunDir.z,max(.132,uSunDir.y))/max(.43,uSunDir.x);
        float pen=.012+.0057*run;
        vec2 bars=abs(fract((face-vec2(1.,.58))/vec2(1.86,2.52)+.5)-.5)*vec2(1.86,2.52);
        float pane=smoothstep(.037,.045+pen,bars.x)*smoothstep(.035,.058+pen,bars.y);
        float border=smoothstep(.34,.58,face.x)*smoothstep(.46,.61,face.y)*(1.-smoothstep(7.52,7.72,face.y));
        float reception=1.-smoothstep(.0,.6,abs(vWP.z+13.88));
        float oakSun=reception*(.19+.44*smoothstep(-.4,.45,sin(vWP.x*1.53+vWP.y*.64)));
        // The ray-traced data resolves the actual robot and counter silhouettes.
        // At non-sunset sun angles, hand back to the dynamic shadow map.
        vec3 rt=vec3(1.);
        if(paving>.5)rt=atriumTrace(vWP);
        float sunset=uAtrium.x*(1.-smoothstep(.008,.1,abs(uSunDir.y-.105)));
        float lightMask=max(paving,oakSun)*border*uAtrium.x;
        float sunVis=mix(1.,rt.g,sunset);
        outgoingLight*=mix(.32,1.,rt.r)*mix(.53,1.,sunVis);
        pane*=sunVis;
        outgoingLight*=1.-lightMask*(1.-pane)*.68;
        outgoingLight+=diffuseColor.rgb*lightMask*pane*vec3(1.05,.555,.24)*(.86+.68*gAO);
        vec3 fromBulb=vec3(17.39,1.75,-10.90)-vWP;
        // Large patches of reflected light remain when the source leaves
        // the frame. The floor visibility bake occludes their diffuse return.
        if (uAtrium.w>.5) {
          vec3 east=vec3(22.84,3.8,-5.7)-vWP;
          vec3 returnSpot=vec3(18.9,.63,-7.95)-vWP;
          vec3 west=vec3(3.21,1.21,-7.2)-vWP;
          vec3 amber=vec3(16.38,1.03,-9.38)-vWP;
          float incidence=.38+.62*max(0.,dot(gN,east*inversesqrt(.1+dot(east,east))));
          vec3 spill=vec3(.39,.73,1.12)*(incidence*3.1/(5.+dot(east,east))+.26/(1.6+dot(returnSpot,returnSpot)));
          spill+=vec3(1.,.26,.046)*.069/(.7+dot(amber,amber));
          spill+=vec3(1.,.42,.105)*uAtrium.y*(2.45/(2.+dot(amber,amber))+3.45/(2.2+dot(west,west)));
          outgoingLight+=diffuseColor.rgb*spill*rt.r*(.28+.72*gAO)*(1.-.49*gWet);
        }
        float warmth=1./(.65+dot(fromBulb,fromBulb)*.48);
        outgoingLight+=diffuseColor.rgb*vec3(1.65,.645,.122)*warmth*uAtrium.y*mix(.24,1.,rt.b)*(.86+.44*fine);
      }
      #ifdef MIRROR
        if (uMirrorOn > .5 && up > .5) {
          vec2 suv = gl_FragCoord.xy / uRes; suv.y = 1. - suv.y; float dist = length(vViewPosition);
          float fr = pow(1. - clamp(dot(normalize(vViewPosition), normal), 0., 1.), 4.);
          float polish = uMirrorK * (1. - age) * (1. - texRough * .9), wetK = gWet;
          vec2 rip = (texture2D(uNoise, vWP.xz * .5 + uTime * .012).rg - .5) * .014 * wetK / (1. + dist * .1);
          // drips from the roof: rings, in a few places, one after another
          if (wetK > .1 && (paving<.5 || dripMask>.5)) { vec2 cq = vWP.xz * .42, ic = floor(cq); float h = fract(sin(dot(ic, vec2(12.99, 78.23))) * 43758.5), tt = fract(uTime * (.12 + .12 * h) + h * 7.); vec2 cc = (fract(cq) - .5 - (vec2(h, fract(h * 57.)) - .5) * .5) / .42; float rr = length(cc), w = rr - tt * 1.25;
            rip += cc / (rr + .05) * sin(w * 38.) * exp(-abs(w) * 13.) * (1. - tt) * step(.5, h) * .022 * wetK; }
          // rain through the open roof: rings everywhere, small and quick
          vec2 panelCell=floor(vWP.xz * vec2(.64,.57));
          float missingPane=step(.30,fract(sin(dot(panelCell,vec2(12.9,78.2)))*4375.5));
          float sheltered=step(14.4,vWP.x)*step(vWP.x,19.)*step(vWP.z,-10.2);
          float runoff=missingPane*(1.-sheltered)*step(-10.7,vWP.z);
          if (uRain*runoff > .01 && wetK > .05) for (int n = 0; n < 2; n++) { float fs = n == 0 ? 2.6 : 4.1; vec2 cq = vWP.xz * fs + float(n) * 13.7, ic = floor(cq); float ph = uTime * 1.35 + fract(sin(dot(ic, vec2(41.3, 17.9))) * 9871.3), ep = floor(ph), tt = fract(ph), h = fract(sin(dot(ic + ep * 3.1, vec2(12.99, 78.23))) * 43758.5), h2 = fract(h * 57.3); vec2 cc = (fract(cq) - .5 - (vec2(h, h2) - .5) * .45) / fs; float rr = length(cc), w = rr - tt * .20;
            rip += cc / (rr + .004) * sin(w * 150.) * exp(-abs(w) * 55.) * (1. - tt) * step(1. - uRain * .75, fract(h * 91.7)) * .050 * wetK / (1. + dist * .22); }
          float splash=0.;
          if(wetK>0.05){
            // Push a low bow wave out from both wheels. Footfalls remain circular.
            for(int j=0;j<4;j++) {
              vec4 track=uTracks[j];
              float life=uTime-track.z;
              if(track.w<=0. || life<0. || life>1.3) continue;
              vec2 v=vWP.xz-track.xy;
              float r=length(v),x=r-.04-.93*life;
              float wv=cos(x*57.)*exp(-abs(x)*16.-life*1.55);
              rip+=v/(r+.04)*wv*.116*track.w*wetK;
              splash+=abs(wv)*track.w*.11;
            }
            // Damped circular waves from the last five steps or landings.
            for(int j=0;j<5;j++) {
              vec4 drop=uWake[j];
              float ageS=uTime-drop.z;
              if(ageS<0. || ageS>1.8)continue;
              vec2 v=vWP.xz-drop.xy;
              float d=length(v), front=d-.1-1.55*ageS;
              float envelope=exp(-19.*abs(front)-1.9*ageS);
              splash+=envelope*.22*drop.w;
              rip += v/(d+.055) * cos(64.*front) * envelope * .18 * wetK * drop.w;
            }
            vec2 fetch = vWP.xz*vec2(.09,.30)+vec2(.15,-.065)*uTime;
            vec3 chop=texture2D(uNoise,fetch).rgb;
            float gust=.6+.4*sin(uTime*.86+vWP.x*.3);
            splash+=smoothstep(.002,.016,length(rip))*.056;
            rip += (chop.rg-.5)*.023*wetK*gust*uRain*runoff;
          }
          float lod = mix(mix(3.4, 1.6, smoothstep(1., 16., dist)) + texRough * 1.4, .3, wetK), bl = (1. - wetK) * .010; vec3 rf = vec3(0.);
          // The mirror holds radiance above the floor. Blur the reflected
          // footprint across the slope of each wet slab, keeping dry edges matte.
          if(paving>.5 && uAtrium.w>.5){
            vec2 grain=texture2D(uNoise,vWP.xz*vec2(.95,3.35)+uTime*.004).rg-.5;
            float scuff=clamp(.19+texRough*.47+grain.g*.51+stoneRelief*.72,.0,1.);
            float stretch=.52+.48*smoothstep(1.7,12.,dist);
            rip+=vec2(.009,.021)*grain*wetK*stretch;
            lod+=wetK*(.39+1.16*scuff)*stretch;
            bl+=wetK*(.0011+.0036*scuff)*stretch;
          }
          for (int i = 0; i < 4; i++) { float o = float(i) - 1.5; rf += textureLod(uMirror, suv + rip + vec2(fract(o * .77) * .5 - .25, o) * bl + (1. - wetK) * (normal.xy - N0.xy) * .03, lod).rgb; }
          rf /= 4.; float k = max(polish * (.12 + .88 * fr), wetK * (.13 + .87 * pow(fr, .85)));
          if(paving>.5 && uAtrium.w>.5){
            // Sloped rainwater carries the actual beam and window into the room.
            k+=wetK*(.11+.18*sqrt(fr))*(1.-stoneRelief);
            float bay=smoothstep(7.,23.,vWP.x);
            vec3 cool=vec3(.031,.061,.10)*(.33+.67*bay);
            rf=mix(rf*vec3(1.04,1.12,1.17),cool,.23*smoothstep(1.,13.,dist));
          }
          outgoingLight = mix(outgoingLight, rf, clamp(k, 0., .95));
          if (paving>.5) {
            // Local highlights have to break at the mortar and follow the moving water.
            vec3 ray=normalize(vWP-cameraPosition);
            vec3 reflected=reflect(ray,normalize(vec3(rip.x*1.45,1.,rip.y*1.7)));
            vec3 amber=vec3(1.,.39,.068);
            vec3 dl=vec3(17.39,1.75,-10.90)-vWP;
            float nearLamp=max(0.,dot(normalize(dl),reflected));
            float pillar=smoothstep(.15,.55,nearLamp)*exp(-abs(normalize(dl).x*reflected.z-normalize(dl).z*reflected.x)*21.);
            float sparkle=.17+smoothstep(.44,.67,texture2D(uNoise,vWP.xz*vec2(1.9,7.5)+rip).r)*1.3;
            float amberPath=(pow(nearLamp,92.)*1.9+.38*pillar)*sparkle;
            outgoingLight+=amber*amberPath*uAtrium.y*wetK;
            outgoingLight+=vec3(.31,.445,.53)*splash*wetK;
            if(uAtrium.w>.5){
              vec3 moon=normalize(vec3(.984,.167,-.112));
              vec2 slope=texture2D(uNoise,vWP.xz*vec2(1.2,4.7)+rip*1.5).rg-.5;
              vec3 westDir=normalize(vec3(2.22,1.63,-7.)-vWP);
              float polar=max(0.,dot(westDir,reflected));
              float track=exp(-abs(westDir.x*reflected.z-westDir.z*reflected.x)*18.)*smoothstep(.31,.9,polar);
              outgoingLight+=amber*wetK*uAtrium.y*(.72*pow(polar,54.)+.19*track)*sparkle;
              float crossSea=reflected.z*moon.x-reflected.x*moon.z;
              float band=exp(-abs(crossSea+slope.x*.11)*15.);
              float core=pow(max(0.,dot(moon,reflected)),235.);
              float floorGlaze=smoothstep(9.,19.,vWP.x)*smoothstep(.07,.55,reflected.x);
              float silver=(.12*band+.63*core)*floorGlaze*(.45+1.32*smoothstep(-.2,.27,slope.y));
              outgoingLight+=vec3(.40,.66,.97)*silver*wetK;
              // Wet fragments along the edges of the service cable catch the LEDs.
              float path=abs(vWP.z+7.+(vWP.x-2.)*.009);
              float route=smoothstep(1.9,2.4,vWP.x)*(1.-smoothstep(13.1,13.4,vWP.x));
              float diode=.55+.45*cos((13.2-vWP.x-.21)*7.57);
              float live=step(2.5,uAtrium.w)*(1.-.88*step(3.5,uAtrium.w));
              outgoingLight+=amber*route*live*exp(-path*5.2)*(.05+.23*diode)*(.33+wetK);
            }
            vec3 tr=atriumTrace(vWP);
            outgoingLight*=mix(.59,1.,tr.r);
            outgoingLight*=1.-.48*stoneRelief;
            vec3 sundir=normalize(uSunDir);
            float ribbon=pow(max(0.,dot(sundir,reflected)),38.);
            outgoingLight+=vec3(1.,.56,.20)*uAtrium.x*tr.g*ribbon*(.155+.32*fine)*(1.-stoneRelief);
          }
        }
      #endif
      #include <opaque_fragment>`)
      .replace('#include <fog_fragment>', FOG);
  };
  m.customProgramCacheKey = () => 'surf' + JSON.stringify(m.defines);
  return m;
}
export const FOG = /* glsl */`
      #ifdef USE_FOG
        float fogA = 1. - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth); vec3 vdir = normalize(vWP - cameraPosition);
        // far things take the colour of the air behind them, not one colour for the whole horizon
        vec2 fuv = vec2(atan(vdir.z, vdir.x) / 6.2831853 + .5, sqrt(asin(clamp(vdir.y * .5 + .035, .02, .5)) / 1.5707963)); vec3 air = mix(textureLod(uSky, fuv, 0.).rgb * mix(.42, .82, smoothstep(.25, .9, fogA)), fogColor, uFogN);
        // mist: it lies low, in patches, and gathers with distance
        if (uMist > .001) { vec3 q = vWP * .011 + vec3(uTime * .006, 0., uTime * .003); float pn = .5 + .5 * sin(q.x * 1.9 + 1.7 * sin(q.z * 1.6 + .6 * sin(q.x * 3.1)) + q.y * 2.) * sin(q.z * 2.3 + 1.4 * sin(q.x * 1.3 + 2.)); float ly = vWP.y + 7. * sin(q.x * 1.1 + q.z * .7), lay = smoothstep(-60., -44., ly) * (1. - smoothstep(-36., -6., ly)) * .85 + .22 * (1. - smoothstep(-11., 1., vWP.y)) * smoothstep(-24., -12., vWP.y); float mA = uMist * smoothstep(10., 210., vFogDepth) * smoothstep(.22, .85, pn) * min(lay, 1.); fogA = 1. - (1. - fogA) * (1. - mA); air = mix(air, mix(textureLod(uSky, vec2(fuv.x, .30), 0.).rgb, textureLod(uSky, vec2(fuv.x, .16), 0.).rgb, .4) * .70, mA * (1. - uFogN)); float mw = max(air.r - air.b, 0.); air = mix(air, vec3(dot(air, vec3(.35, .5, .15))) * vec3(1.0, .90, 1.16), min(.72, mw * 6.) * mA * (1. - uFogN)); }
        gl_FragColor.rgb = mix(gl_FragColor.rgb, air, fogA) + uSunCol * (1. - exp(-min(vFogDepth, 26.) * uHaze)) * (.10 + pow(max(dot(vdir, uSunDir), 0.), 5.));
      #endif`;

// ---- where each baked face lives on the sheet. Every large face asks for a place, tallest first,
// so the same building always lays out the same way and the picture baked for it still fits.
export const SHEET = { W: 2048, faces: [], used: 0, add(w, h, d) { const n = Math.max(2, Math.min(700, Math.ceil(w * d))), m = Math.max(2, Math.min(700, Math.ceil(h * d))); this.faces.push({ n, m, x: 0, y: 0 }); return this.faces.length - 1; },
  pack() { const o = this.faces.map((f, i) => i).sort((a, b) => this.faces[b].m - this.faces[a].m || this.faces[b].n - this.faces[a].n || a - b); let x = 0, y = 0, row = 0; for (const i of o) { const f = this.faces[i]; if (x + f.n + 2 > this.W) { x = 0; y += row; row = 0; } f.x = x + 1; f.y = y + 1; x += f.n + 2; row = Math.max(row, f.m + 2); } this.used = y + row; return this.used; } };

// Boxes in plan coordinates, merged per material. UVs are metres.
export class Builder {
  constructor(density = 0, place = 0) { this.parts = new Map(); this.d = density; this.place = place; }
  part(mat) { let p = this.parts.get(mat); if (!p) this.parts.set(mat, p = { pos: [], nor: [], uv: [], col: [], mn: [], mx: [], e: [], lm: [], idx: [] }); return p; }
  // b = [x0,x1,y0,y1,z0,z1] (plan). room = AO bounds in the same order. flush: its edges meet its neighbours', so they are not eased.
  box(mat, b, { room = null, tint = 1, skip = '', m4 = null, swap = false, flush = false, ghost = false } = {}) {
    const p = this.part(mat), size = mat.userData.size || 1, bake = this.d && !mat.isMeshBasicMaterial && !mat.transparent;
    const lo = [b[0], b[4], -b[3]], hi = [b[1], b[5], -b[2]];
    const rl = room ? [room[0], room[4], -room[3]] : [-1e5, -1e5, -1e5], rh = room ? [room[1], room[5], -room[2]] : [1e5, 1e5, 1e5];
    const F = [['e', 0, 1], ['w', 0, -1], ['t', 1, 1], ['b', 1, -1], ['s', 2, 1], ['n', 2, -1]];
    const col = Array.isArray(tint) ? tint : [tint, tint, tint], n = [...'xyz'].map((_, i) => hi[i] - lo[i]), seed = Math.abs(Math.sin(b[0] * 12.9 + b[2] * 78.2 + b[4] * 37.7)) * 7 % 1;
    for (const [name, ax, sg] of F) {
      if (skip.includes(name)) continue;
      const u = ax === 0 ? 2 : 0, v = ax === 1 ? 2 : 1, base = p.pos.length / 3, hu = n[u] / 2, hv = n[v] / 2, id = bake && hu * hv > 0.0012 ? SHEET.add(hu * 2, hv * 2, this.d) : -1, loose = !flush && Math.max(n[0], n[1], n[2]) < 3 ? seed : 0;
      if (ghost) continue;                                       // keeps its place in the baked light; something sculpted stands there instead
      for (const [i, j] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const q = [0, 0, 0]; q[ax] = sg > 0 ? hi[ax] : lo[ax]; q[u] = i ? hi[u] : lo[u]; q[v] = j ? hi[v] : lo[v];
        const nn = [0, 0, 0]; nn[ax] = sg;
        let uv = [q[u] / size + loose, (ax === 1 ? -q[v] : q[v]) / size + loose * 1.7]; if (swap) uv = [uv[1], uv[0]];
        if (m4) { const w = new THREE.Vector3(...q).applyMatrix4(m4), t = new THREE.Vector3(...nn).transformDirection(m4); p.pos.push(w.x, w.y, w.z); p.nor.push(t.x, t.y, t.z); }
        else { p.pos.push(...q); p.nor.push(...nn); }
        p.uv.push(...uv); p.col.push(...col); p.mn.push(...rl); p.mx.push(...rh); p.lm.push(id, i, j); if (flush) p.e.push(0, 0, 9, 9); else p.e.push(i ? hu : -hu, j ? hv : -hv, hu, hv);
      }
      const flip = (ax === 0 ? 1 : ax === 1 ? 1 : -1) * sg > 0;    // winding from the axis pair above
      p.idx.push(...(flip ? [base, base + 2, base + 1, base, base + 3, base + 2] : [base, base + 1, base + 2, base, base + 2, base + 3]));
    }
  }
  // Any three.js geometry, already in world space. sheet: [w, h] in metres gives it a place in the baked light, by its own uv.
  geo(mat, g, { tint = 1, room = null, sheet = null } = {}) {
    const p = this.part(mat), base = p.pos.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color, size = mat.userData.size || 1, id = sheet && this.d ? SHEET.add(sheet[0], sheet[1], this.d) : -1;
    const col = Array.isArray(tint) ? tint : [tint, tint, tint];
    const rl = room ? [room[0], room[4], -room[3]] : [-1e5, -1e5, -1e5], rh = room ? [room[1], room[5], -room[2]] : [1e5, 1e5, 1e5];
    for (let i = 0; i < P.count; i++) {
      p.pos.push(P.getX(i), P.getY(i), P.getZ(i)); p.nor.push(N.getX(i), N.getY(i), N.getZ(i));
      let ax = Math.abs(N.getX(i)), ay = Math.abs(N.getY(i)), az = Math.abs(N.getZ(i));
      if (g.userData.faceUV) { const f = i - i % 3; ax = ay = az = 0; for (let k = f; k < f + 3; k++) { ax += N.getX(k) / 3; ay += N.getY(k) / 3; az += N.getZ(k) / 3; } ax = Math.abs(ax); ay = Math.abs(ay); az = Math.abs(az); }
      if (g.userData.keepUV) p.uv.push(U.getX(i), U.getY(i));
      else if (ay > 0.6) p.uv.push(P.getX(i) / size, P.getZ(i) / size); else if (ax > az) p.uv.push(P.getZ(i) / size, P.getY(i) / size); else p.uv.push(P.getX(i) / size, P.getY(i) / size);
      if (C) p.col.push(C.getX(i) * col[0], C.getY(i) * col[1], C.getZ(i) * col[2]); else p.col.push(...col); p.mn.push(...rl); p.mx.push(...rh); p.e.push(0, 0, 9, 9); p.lm.push(id, U ? U.getX(i) : 0, U ? U.getY(i) : 0);
    }
    if (g.index) for (let i = 0; i < g.index.count; i++) p.idx.push(base + g.index.getX(i)); else for (let i = 0; i < P.count; i++) p.idx.push(base + i);
  }
  build(group, { cast = true, receive = true } = {}) {
    for (const [mat, p] of this.parts) {
      const g = new THREE.BufferGeometry(), f = (a, n) => new THREE.Float32BufferAttribute(a, n), L = new Float32Array(p.lm.length);
      for (let i = 0; i < p.lm.length / 3; i++) { const q = SHEET.faces[p.lm[i * 3]]; L[i * 3 + 2] = this.place; if (q) { L[i * 3] = (q.x + p.lm[i * 3 + 1] * q.n) / SHEET.W; L[i * 3 + 1] = (q.y + p.lm[i * 3 + 2] * q.m) / SHEET.used; } else L[i * 3] = -1; }
      g.setAttribute('position', f(p.pos, 3)); g.setAttribute('normal', f(p.nor, 3)); g.setAttribute('uv', f(p.uv, 2)); g.setAttribute('color', f(p.col, 3));
      g.setAttribute('aMin', f(p.mn, 3)); g.setAttribute('aMax', f(p.mx, 3)); g.setAttribute('aE', f(p.e, 4)); g.setAttribute('aLM', f(L, 3)); g.setIndex(p.idx);
      const mesh = new THREE.Mesh(g, mat); mesh.castShadow = cast && !mat.transparent; mesh.receiveShadow = receive; if (!mat.transparent) mesh.layers.enable(1); group.add(mesh);
    }
    this.parts.clear(); return group;
  }
}
