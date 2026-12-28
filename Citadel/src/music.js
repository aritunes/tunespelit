// Ari Pulkkinen • HOPE. Decode only the current cue, after user interaction.
import dusk from './score/dusk.mp3';
import photo from './score/photo.mp3';
import signal from './score/signal.mp3';
import orbit from './score/orbit.mp3';
import garden from './score/garden.mp3';
import reunion from './score/reunion.mp3';
import light from './score/light.mp3';

const clips = { dusk, photo, signal, orbit, garden, reunion, light };

export function makeMusic(ac, master, opts) {
  const bus = ac.createGain();
  bus.connect(master);
  let current, run, pending = 0, level = -1;
  const heard = new Set();

  function fade() {
    if (!current) return;
    const { source, gain } = current;
    gain.gain.setTargetAtTime(0, ac.currentTime, 0.58);
    source.stop(ac.currentTime + 3);
    current = null;
  }

  async function cue(id) {
    if (heard.has(id)) return;
    heard.add(id);
    const token = ++pending;
    try {
      const buffer = await ac.decodeAudioData(clips[id].slice().buffer);
      if (token !== pending) return;
      fade();
      const source = ac.createBufferSource(), gain = ac.createGain();
      source.buffer = buffer;
      source.connect(gain).connect(bus);
      source.onended = () => {
        source.disconnect();
        gain.disconnect();
        if (current?.source === source) current = null;
      };
      current = { source, gain };
      source.start();
    } catch (error) { console.warn('Score unavailable', id, error); }
  }

  function tick(s, active, storm) {
    const target = document.hidden ? 0 : opts.music * (active ? 0.8 : 0.14);
    if (target !== level) {
      level = target;
      bus.gain.setTargetAtTime(level, ac.currentTime, 0.12);
    }
    if (!active) return;
    if (s !== run) {
      run = s;
      pending++;
      fade();
      heard.clear();
    }
    if (storm) return cue('garden');
    if(s.hydro){
      if(s.era===2060)return cue(s.hydro.step==='shelter'?'signal':'dusk');
      if(s.hydro.step==='done')return cue('light');
      if(s.hydro.step==='kit')return cue('orbit');
      return;
    }
    if (s.era === 2060) return cue(s.message ? 'signal' : 'dusk');
    if (s.firstLight) return cue('light');
    if (s.atriumLit || s.recording) return cue('reunion');
    return cue(s.arrived ? 'garden' : 'orbit');
  }
  return { tick, cue };
}