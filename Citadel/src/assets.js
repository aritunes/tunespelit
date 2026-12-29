// Everything that was made ahead of time (art/*.py; modelled and painted for this game, some surfaces from public-domain scans, see THIRD_PARTY.md),
// carried inside the page and unpacked before the first frame.
import worn_c from './assets/worn_c.webp'; import worn_n from './assets/worn_n.webp'; import concrete_c from './assets/concrete_c.webp'; import concrete_n from './assets/concrete_n.webp'; import floor_c from './assets/floor_c.webp'; import floor_n from './assets/floor_n.webp'; import oak_c from './assets/oak_c.webp'; import oak_n from './assets/oak_n.webp';
import metal_c from './assets/metal_c.webp'; import metal_n from './assets/metal_n.webp'; import rust_c from './assets/rust_c.webp'; import rust_n from './assets/rust_n.webp'; import panel_c from './assets/panel_c.webp'; import panel_n from './assets/panel_n.webp'; import rock_c from './assets/rock_c.webp'; import rock_n from './assets/rock_n.webp';
import bark_c from './assets/bark_c.webp'; import bark_n from './assets/bark_n.webp'; import cloth_c from './assets/cloth_c.webp'; import cloth_n from './assets/cloth_n.webp'; import forest_c from './assets/forest_c.webp'; import forest_n from './assets/forest_n.webp'; import moss_c from './assets/moss_c.webp'; import moss_n from './assets/moss_n.webp';
import litter_c from './assets/litter_c.webp'; import litter_n from './assets/litter_n.webp'; import gravel_c from './assets/gravel_c.webp'; import gravel_n from './assets/gravel_n.webp'; import sea_n from './assets/sea_n.webp'; import leaf_c from './assets/leaf_c.webp'; import leaf_n from './assets/leaf_n.webp'; import tree_c from './assets/tree_c.webp'; import tree_n from './assets/tree_n.webp';
import sky_arrive from './assets/sky_arrive.webp'; import sky_dusk from './assets/sky_dusk.webp'; import sky_storm from './assets/sky_storm.webp'; import sky_day2280 from './assets/sky_day2280.webp'; import sky_dawn2280 from './assets/sky_dawn2280.webp'; import sky_squall2280 from './assets/sky_squall2280.webp'; import cov_squall2280 from './assets/cov_squall2280.webp'; import sky_eve2280 from './assets/sky_eve2280.webp';
import cov_arrive from './assets/cov_arrive.webp'; import cov_dusk from './assets/cov_dusk.webp'; import cov_storm from './assets/cov_storm.webp'; import cov_day2280 from './assets/cov_day2280.webp'; import cov_dawn2280 from './assets/cov_dawn2280.webp'; import cov_eve2280 from './assets/cov_eve2280.webp';
import earth_c from './assets/earth_c.webp'; import earth_a from './assets/earth_a.webp'; import lm2060 from './assets/lm2060.webp'; import lm2280 from './assets/lm2280.webp'; import lmKey from './assets/lm.json';
import leafUV from './assets/leaf.json';
import trace2060 from './assets/trace2060.webp';
import trace2280 from './assets/trace2280.webp';
import creek from './assets/creek.webp';
const ALL = { creek, trace2060, trace2280, worn_c, worn_n, concrete_c, concrete_n, floor_c, floor_n, oak_c, oak_n, metal_c, metal_n, rust_c, rust_n, panel_c, panel_n, rock_c, rock_n, bark_c, bark_n, cloth_c, cloth_n, forest_c, forest_n, moss_c, moss_n, litter_c, litter_n, gravel_c, gravel_n, sea_n, leaf_c, leaf_n, tree_c, tree_n, sky_arrive, sky_dusk, sky_storm, sky_day2280, sky_dawn2280, sky_squall2280, cov_squall2280, sky_eve2280, cov_arrive, cov_dusk, cov_storm, cov_day2280, cov_dawn2280, cov_eve2280, earth_c, earth_a };
export const IMG = {}, LEAF = leafUV, LM = { key: lmKey };
// six grey sheets stacked in one tall picture -> two textures of three
async function sheets(bytes) {
  const b = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' }), w = b.width, h = b.height / 6, c = new OffscreenCanvas(w, h), g = c.getContext('2d', { willReadFrequently: true }), out = [new Uint8Array(w * h * 4), new Uint8Array(w * h * 4)];
  for (let k = 0; k < 6; k++) { g.drawImage(b, 0, -k * h); const d = g.getImageData(0, 0, w, h).data, o = out[k / 3 | 0], q = k % 3; for (let i = q; i < o.length; i += 4) o[i] = d[i - q]; } b.close(); return { w, h, out };
}
export async function loadAssets(low) {
  [LM[2060], LM[2280]] = await Promise.all([sheets(lm2060), sheets(lm2280)]);
  await Promise.all(Object.entries(ALL).map(async ([k, bytes]) => { const o = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }, b = await createImageBitmap(new Blob([bytes], { type: 'image/webp' }), o), half = low && b.width >= 1024 && !k.startsWith('leaf');
    IMG[k] = half ? await createImageBitmap(b, { ...o, imageOrientation: 'none', resizeWidth: b.width / 2, resizeHeight: b.height / 2, resizeQuality: 'medium' }) : b; ALL[k] = null; }));
}
