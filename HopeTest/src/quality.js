import { OPT_KEY } from './names.js';
// a computer drawing without a graphics card starts on the light picture
function noGPU() { try { const g = document.createElement('canvas').getContext('webgl2'), x = g.getExtension('WEBGL_debug_renderer_info'), n = String(g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER)); g.getExtension('WEBGL_lose_context')?.loseContext(); return /swiftshader|llvmpipe|softpipe|basic render|software/i.test(n); } catch { return false; } }
let q = null;
export function quality() { if (q) return q; q = new URLSearchParams(location.search).get('q'); if (!q) try { q = JSON.parse(localStorage.getItem(OPT_KEY) || '{}').quality; } catch { /* private mode */ } return q = q || (matchMedia('(pointer: coarse)').matches || noGPU() ? 'low' : 'max'); }
