// audio.js - all sound in the game, with the Web Audio API.
// Two kinds of sound:
//   1) SYNTHESISED here in code (phone bell, wall clock, heartbeat, low drone...).
//      No files needed, so the game always has atmosphere.
//   2) FILES: the character voices (assets/audio/voices) and the gramophone song
//      (assets/audio/music). If a file is missing,
//      the game simply continues silently - it never breaks.
// Browsers only allow sound after the player clicks, so init() is called on "افتح الملف".

let ctx = null;
let master = null;
let muted = false;
const loops = {};          // running background layers: { name: stopFunction }
const bufferCache = new Map();

export function init() {
    if (ctx) return;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);
}

export function toggleMute() {
    muted = !muted;
    if (master) master.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.1);
    return muted;
}

// ---------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------
function noiseBuffer(seconds = 1) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
}

// A short sound envelope: quick attack, then fade out
function envelope(gainNode, start, peak, length) {
    gainNode.gain.setValueAtTime(0.0001, start);
    gainNode.gain.exponentialRampToValueAtTime(peak, start + 0.005);
    gainNode.gain.exponentialRampToValueAtTime(0.0001, start + length);
}

// Click of a domino / backgammon piece: a tiny burst of filtered noise
function clack(when, pitch = 2500, volume = 0.25, destination = master) {
    const source = ctx.createBufferSource();
    source.buffer = noiseBuffer(0.1);
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = pitch;
    filter.Q.value = 8;
    const gain = ctx.createGain();
    envelope(gain, when, volume, 0.06);
    source.connect(filter).connect(gain).connect(destination);
    source.start(when);
    source.stop(when + 0.1);
}

// ---------------------------------------------------------------
// Sound effects
// ---------------------------------------------------------------
export const sfx = {
    // old telephone bell: two metal tones ringing fast
    phone() {
        if (!ctx) return;
        const t = ctx.currentTime;
        for (let ring = 0; ring < 2; ring++) {
            for (let i = 0; i < 18; i++) {
                const when = t + ring * 1.6 + i * 0.05;
                for (const freq of [1250, 1660]) {
                    const osc = ctx.createOscillator();
                    osc.type = 'triangle';
                    osc.frequency.value = freq;
                    const gain = ctx.createGain();
                    envelope(gain, when, 0.05, 0.05);
                    osc.connect(gain).connect(master);
                    osc.start(when);
                    osc.stop(when + 0.06);
                }
            }
        }
    },

    // glass bottle falling and rolling
    glass() {
        if (!ctx) return;
        const t = ctx.currentTime;
        [0, 0.18, 0.3, 0.38].forEach((delay, i) => {
            const osc = ctx.createOscillator();
            osc.frequency.value = 2600 + i * 300;
            const gain = ctx.createGain();
            envelope(gain, t + delay, 0.12 / (i + 1), 0.25);
            osc.connect(gain).connect(master);
            osc.start(t + delay);
            osc.stop(t + delay + 0.3);
        });
    },

    // a car engine idling then stopping (1920s motor: low and uneven)
    engine(seconds = 3) {
        if (!ctx) return;
        const t = ctx.currentTime;
        const osc = ctx.createOscillator();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(38, t);
        osc.frequency.linearRampToValueAtTime(22, t + seconds);
        const filter = ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 180;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.linearRampToValueAtTime(0.35, t + 0.5);
        gain.gain.linearRampToValueAtTime(0.0001, t + seconds);
        osc.connect(filter).connect(gain).connect(master);
        osc.start(t);
        osc.stop(t + seconds);
    },

    // footsteps on a wooden floor
    steps(count = 4) {
        if (!ctx) return;
        for (let i = 0; i < count; i++) clack(ctx.currentTime + i * 0.55, 180, 0.5);
    },

    // dramatic hit for cliffhangers: low boom + high string scratch
    stinger() {
        if (!ctx) return;
        const t = ctx.currentTime;
        const boom = ctx.createOscillator();
        boom.frequency.setValueAtTime(90, t);
        boom.frequency.exponentialRampToValueAtTime(30, t + 1.5);
        const g1 = ctx.createGain();
        envelope(g1, t, 0.6, 1.8);
        boom.connect(g1).connect(master);
        boom.start(t);
        boom.stop(t + 2);

        const scratch = ctx.createOscillator();
        scratch.type = 'sawtooth';
        scratch.frequency.value = 1180;
        const g2 = ctx.createGain();
        envelope(g2, t, 0.06, 1.2);
        scratch.connect(g2).connect(master);
        scratch.start(t);
        scratch.stop(t + 1.3);
    },

    right() {
        if (!ctx) return;
        [523, 659, 784].forEach((freq, i) => {
            const osc = ctx.createOscillator();
            osc.type = 'triangle';
            osc.frequency.value = freq;
            const gain = ctx.createGain();
            envelope(gain, ctx.currentTime + i * 0.08, 0.12, 0.5);
            osc.connect(gain).connect(master);
            osc.start(ctx.currentTime + i * 0.08);
            osc.stop(ctx.currentTime + i * 0.08 + 0.6);
        });
    },

    wrong() {
        if (!ctx) return;
        const osc = ctx.createOscillator();
        osc.type = 'square';
        osc.frequency.setValueAtTime(160, ctx.currentTime);
        osc.frequency.linearRampToValueAtTime(90, ctx.currentTime + 0.4);
        const gain = ctx.createGain();
        envelope(gain, ctx.currentTime, 0.08, 0.45);
        osc.connect(gain).connect(master);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
    },

    // rubber stamp on paper ("CLOSED")
    stamp() {
        if (!ctx) return;
        clack(ctx.currentTime, 120, 0.9);
        clack(ctx.currentTime + 0.02, 400, 0.3);
    },
};

// ---------------------------------------------------------------
// Background layers (moods). Each start function returns a stop function.
// ---------------------------------------------------------------
const layers = {
    // an old wall clock in the quiet house: tick ... tock, one per second
    clock() {
        const tick = (high) => {
            const t = ctx.currentTime;
            const osc = ctx.createOscillator();
            osc.type = 'square';
            osc.frequency.value = high ? 2300 : 1900;
            const filter = ctx.createBiquadFilter();
            filter.type = 'bandpass';
            filter.frequency.value = 2000;
            const gain = ctx.createGain();
            envelope(gain, t, 0.05, 0.03);
            osc.connect(filter).connect(gain).connect(master);
            osc.start(t);
            osc.stop(t + 0.05);
        };
        let high = true;
        const timer = setInterval(() => { tick(high); high = !high; }, 1000);
        return () => clearInterval(timer);
    },

    // horror drone: two low detuned tones that slowly beat against each other
    drone() {
        const out = ctx.createGain();
        out.gain.value = 0.0001;
        out.gain.setTargetAtTime(0.07, ctx.currentTime, 2);   // quiet: felt more than heard
        out.connect(master);
        const oscs = [55, 55.7, 82.4].map((freq) => {
            const osc = ctx.createOscillator();
            osc.type = 'sawtooth';
            osc.frequency.value = freq;
            const filter = ctx.createBiquadFilter();
            filter.type = 'lowpass';
            filter.frequency.value = 220;
            osc.connect(filter).connect(out);
            osc.start();
            return osc;
        });
        return () => {
            out.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.8);
            oscs.forEach((osc) => osc.stop(ctx.currentTime + 3));
        };
    },

    // heartbeat: used in the last minute and in the final scene
    heartbeat() {
        const beat = () => {
            const t = ctx.currentTime;
            [0, 0.22].forEach((delay, i) => {
                const osc = ctx.createOscillator();
                osc.frequency.setValueAtTime(70, t + delay);
                osc.frequency.exponentialRampToValueAtTime(40, t + delay + 0.15);
                const gain = ctx.createGain();
                envelope(gain, t + delay, i ? 0.35 : 0.5, 0.2);
                osc.connect(gain).connect(master);
                osc.start(t + delay);
                osc.stop(t + delay + 0.25);
            });
        };
        beat();
        const timer = setInterval(beat, 900);
        return () => clearInterval(timer);
    },
};

export function startLayer(name) {
    if (!ctx || loops[name]) return;
    loops[name] = layers[name]();
}

export function stopLayer(name) {
    loops[name]?.();
    delete loops[name];
}

export function stopAllLayers() {
    Object.keys(loops).forEach(stopLayer);
}

// ---------------------------------------------------------------
// Files: the character voices and the gramophone song
// ---------------------------------------------------------------
// The file's bytes. Asked only once per file: preloadVoices() may have started it already.
const fileBytes = new Map();   // url -> Promise of ArrayBuffer (or null if missing)
function fetchBytes(url) {
    if (!fileBytes.has(url)) {
        fileBytes.set(url, fetch(url)
            .then((res) => (res.ok ? res.arrayBuffer() : null))
            .catch(() => null));
    }
    return fileBytes.get(url);
}

async function loadBuffer(url) {
    if (!bufferCache.has(url)) {
        bufferCache.set(url, fetchBytes(url)
            .then((data) => {
                fileBytes.delete(url);   // the decoded sound is kept instead
                return data ? ctx.decodeAudioData(data) : null;
            })
            .catch(() => null));
    }
    return bufferCache.get(url);
}

// Play a file. Returns { analyser, ended, gain, stop } or null if the file does not exist.
// The analyser tells the dialogue box how loud the voice is right now (the sound bars).
async function playFile(url, volume = 1, loop = false) {
    if (!ctx) return null;
    const buffer = await loadBuffer(url);
    if (!buffer) return null;

    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = loop;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    gain.connect(analyser).connect(master);

    source.connect(gain);
    source.start();

    const ended = new Promise((resolve) => { source.onended = resolve; });
    return { analyser, ended, gain, stop: () => { try { source.stop(); } catch { /* already stopped */ } } };
}

// How loud the sound is right now (0..1): drives the voice bars in the dialogue box
export function loudness(analyser) {
    const data = new Uint8Array(analyser.fftSize);
    analyser.getByteTimeDomainData(data);
    let sum = 0;
    for (const value of data) sum += ((value - 128) / 128) ** 2;
    return Math.min(1, Math.sqrt(sum / data.length) * 4);
}

// Character voices: assets/audio/voices/<id>.mp3 (made by tools/generate_voices.py).
// Only one voice speaks at a time. Missing file = silence, the subtitles still show.
// Changed on every update that re-records lines, so the browser never plays an old copy
const VOICES_VERSION = '3.8';
let currentVoice = null;
const voiceUrl = (id) => `assets/audio/voices/${id}.mp3?v=${VOICES_VERSION}`;

// The free hosting answers slowly, so a voice fetched only when its line starts comes late.
// Right after "start" we download every voice file in the background (about 2.4 MB),
// in the order the story uses them, two at a time so the game's own requests still pass.
let preloadStarted = false;
export async function preloadVoices() {
    if (preloadStarted) return;   // "play again" does not download them a second time
    preloadStarted = true;
    try {
        const res = await fetch(`assets/audio/voices/voices.json?v=${VOICES_VERSION}`);
        const { lines } = await res.json();
        const order = ['intro', 'kaissi', 'officer', 'det_ask', 'obs', 'elvire', 'doorman', 'sergeant',
            'christo', 'moramarco', 'bishara', 'jacoel', 'record', 'accuse', 'final'];
        const rank = (id) => { const i = order.findIndex((p) => id.startsWith(p)); return i < 0 ? order.length : i; };
        const queue = lines.map((line) => line.id).sort((a, b) => rank(a) - rank(b));
        const worker = async () => { while (queue.length) await fetchBytes(voiceUrl(queue.shift())); };
        await Promise.all([worker(), worker()]);
    } catch {
        // preloading is only a speed-up: without it each voice loads when it is needed
    }
}

export async function voice(id) {
    currentVoice?.stop();
    currentVoice = null;
    if (!id) return null;          // voice(null) = just stop talking
    currentVoice = await playFile(voiceUrl(id), 1.2);
    return currentVoice;
}

// The old song on the gramophone in the hall. It loops very quietly; main.js turns it up
// a little when the player walks near the gramophone (setGramophoneVolume).
let gramophone = null;
export async function startGramophone() {
    if (gramophone || !ctx) return;
    gramophone = 'loading';
    const playing = await playFile('assets/audio/music/gramophone.mp3', 0, true);
    if (gramophone !== 'loading') playing?.stop();   // it was switched off while the file loaded
    else gramophone = playing;
}

export function setGramophoneVolume(volume) {
    if (gramophone?.gain) gramophone.gain.gain.setTargetAtTime(volume, ctx.currentTime, 0.3);
}

export function stopGramophone() {
    if (gramophone?.stop) gramophone.stop();
    gramophone = null;
}
