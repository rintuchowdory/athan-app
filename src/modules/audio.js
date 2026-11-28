import { ATHAN_SOURCES, QURAN_CDN } from '../data/surahs.js';

let _ctx = null;
function getCtx() {
  if (!_ctx) _ctx = new (window.AudioContext || window.webkitAudioContext)();
  if (_ctx.state === 'suspended') _ctx.resume();
  return _ctx;
}

let _toneTimer = null;
let _toneNodes = [];

function stopTonePlayback() {
  if (_toneTimer) { clearTimeout(_toneTimer); _toneTimer = null; }
  _toneNodes.forEach(n => { try { n.stop(); } catch { /* already stopped */ } });
  _toneNodes = [];
}

/** Synthesized fallback melody — only for the athan when every stream fails. */
export function playAthanTone(onEnd) {
  stopTonePlayback();
  const ctx   = getCtx();
  const notes = [523.25,587.33,659.25,698.46,783.99];
  let t = ctx.currentTime;
  for (let rep=0; rep<3; rep++) {
    notes.forEach(freq => {
      const osc  = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain); gain.connect(ctx.destination);
      osc.type = 'sine'; osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(0.35, t+0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, t+0.8);
      osc.start(t); osc.stop(t+0.85);
      _toneNodes.push(osc);
      t += 0.5;
    });
    t += 0.3;
  }
  _toneTimer = setTimeout(() => {
    _toneTimer = null; _toneNodes = [];
    if (onEnd) onEnd();
  }, (t - ctx.currentTime)*1000 + 200);
}

/**
 * <audio> wrapper that walks a list of candidate URLs and, if every one of them
 * fails, either plays the synthesized athan tone (fallback: 'tone') or reports
 * the failure to the caller (fallback: 'error').
 *
 * Nothing is fetched until play() is called, so a dead CDN no longer fires a
 * failed request on page load.
 */
export class FallbackAudio {
  constructor(id, { fallback = 'tone' } = {}) {
    this.el       = document.getElementById(id);
    this.fallback = fallback;          // 'tone' | 'error'
    this._urls    = [];
    this._idx     = 0;
    this._synth   = false;             // every URL failed
    this._toneOn  = false;             // synthesized tone is sounding
    this._playing = false;
    this._onEnd = this._onLoad = this._onErr = null;

    this.el.preload = 'none';
    this.el.addEventListener('ended',          () => { this._playing = false; this._onEnd?.(); });
    this.el.addEventListener('loadedmetadata', () => { this._onLoad?.(); });
  }

  /** Register candidate URLs. No network request happens here. */
  load(urls) {
    this._urls  = Array.isArray(urls) ? urls : [];
    this._idx   = 0;
    this._synth = false;
    this._toneOn = false;
    stopTonePlayback();
    this.el.pause();
    this.el.removeAttribute('src');
    this.el.load();
  }

  async _startAt(i) {
    this._idx = i;
    this.el.src = this._urls[i];
    this.el.load();
    await this.el.play();
  }

  async play() {
    this._playing = true;
    this._toneOn  = false;
    this._synth   = false;
    stopTonePlayback();

    for (let i = 0; i < this._urls.length; i++) {
      try {
        await this._startAt(i);
        return true;
      } catch { /* dead source — try the next one */ }
    }

    this._synth = true;
    this._onErr?.('unavailable');

    if (this.fallback === 'tone') {
      this._toneOn = true;
      playAthanTone(() => { this._toneOn = false; this._playing = false; this._onEnd?.(); });
      return true;
    }

    this._playing = false;
    throw new Error('Audio source unavailable');
  }

  pause() {
    this._playing = false;
    if (this._toneOn) { stopTonePlayback(); this._toneOn = false; return; }
    this.el.pause();
  }

  stop() {
    this._playing = false;
    this._toneOn  = false;
    this._synth   = false;
    stopTonePlayback();
    this.el.pause();
    try { this.el.currentTime = 0; } catch { /* not seekable */ }
  }

  restart() {
    if (this._toneOn) { stopTonePlayback(); this._toneOn = false; this._synth = false; return this.play(); }
    try { this.el.currentTime = 0; } catch { /* not seekable */ }
    return this.el.paused ? this.play() : Promise.resolve(true);
  }

  seek(p) {
    if (this._toneOn) return;
    const d = this.el.duration;
    if (d && isFinite(d)) this.el.currentTime = p * d;
  }

  get currentTime() { return this.el.currentTime; }
  get duration()    { return this._toneOn ? 0 : (this.el.duration || 0); }
  get paused()      { return this._toneOn ? false : this.el.paused; }

  onEnd(fn)  { this._onEnd  = fn; }
  onLoad(fn) { this._onLoad = fn; }
  onError(fn){ this._onErr  = fn; }
}

export class AthanManager {
  constructor(audio) { this.audio=audio; this.currentIdx=0; this._load(0); }
  _load(i)  { this.currentIdx=i; this.audio.load(ATHAN_SOURCES[i].urls); }
  select(i) { this.audio.stop(); this._load(i); }
  play()    { return this.audio.play(); }
  toggle()  { return this.audio.paused ? this.audio.play() : (this.audio.pause(), Promise.resolve(true)); }
  stop()    { this.audio.stop(); }
  restart() { return this.audio.restart(); }
  get source() { return ATHAN_SOURCES[this.currentIdx]; }
}

export class QuranManager {
  constructor(audio) { this.audio=audio; this.currentIdx=-1; }
  loadSurah(i) { this.currentIdx=i; this.audio.load([`${QURAN_CDN}${i+1}.mp3`]); return this.audio.play(); }
  toggle()     { if (this.currentIdx<0) return Promise.reject(new Error('no surah selected'));
                 return this.audio.paused ? this.audio.play() : (this.audio.pause(), Promise.resolve(true)); }
  prev()       { if (this.currentIdx>0)   return this.loadSurah(this.currentIdx-1); return Promise.resolve(false); }
  next()       { if (this.currentIdx>=0 && this.currentIdx<113) return this.loadSurah(this.currentIdx+1); return Promise.resolve(false); }
  stop()       { this.audio.stop(); }
}
