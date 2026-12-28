import { loadAssets } from './assets.js';
import { quality } from './quality.js';
loadAssets(quality() === 'low').then(() => import('./main.js')).catch(e => { document.getElementById('load').textContent = 'This browser could not start WebGL 2. Try a current Chrome, Edge, Firefox or Safari.'; console.error(e.stack || e); });
