// intro.js - the opening film (about 60 seconds), played inside the real 3D villa.
// 1) Giza 1927 + the villa at night (who Cicurel was)  2) two masked shadows in the bedroom
// (no victim, no blood)  3) dawn: the phone call. Then the morning comes and main.js starts
// the briefing with Kaissi Pasha.
// Every step can be skipped with the "تخطّي" button.
import * as THREE from 'three';
import * as audio from './audio.js';
import { INTRO } from './story.js';
import { PEOPLE } from './dialogue.js';
import { Person } from './game/people.js';

const $ = (selector) => document.querySelector(selector);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
let skipped = false;

async function beat(ms) {
    for (let t = 0; t < ms && !skipped; t += 100) await wait(100);
}

function caption(text, who = '') {
    $('#cine-name').textContent = who ? (PEOPLE[who]?.name ?? '') : '';
    $('#cine-text').textContent = text;
    $('#cine-caption').classList.toggle('d-none', !text);
}

function title(text) {
    $('#cine-title').textContent = text;
    $('#cine-title').classList.toggle('show', Boolean(text));
}

function black(on) {
    $('#cine-black').classList.toggle('show', on);
}

// Say a line: subtitle + voice; waits until the voice ends (or long enough to read)
async function line(step) {
    if (skipped) return;
    caption(step.text, step.who === 'narrator' ? '' : step.who);
    const playing = step.voice ? await audio.voice(step.voice) : null;
    const minimum = 1200 + step.text.length * 45;
    if (playing) await Promise.race([playing.ended, beat(12000)]);
    await beat(playing ? 400 : minimum);
}

// Move the camera from one place to another over some seconds (cinematic "dolly")
function dolly(engine, from, to, lookFrom, lookTo, seconds) {
    let t = 0;
    const pos = new THREE.Vector3();
    const look = new THREE.Vector3();
    engine.director = (dt, camera) => {
        t = Math.min(1, t + dt / seconds);
        const e = t * t * (3 - 2 * t);
        pos.lerpVectors(from, to, e);
        look.lerpVectors(lookFrom, lookTo, e);
        camera.position.copy(pos);
        camera.lookAt(look);
    };
}

// Two masked shadows for the bedroom scene: dark clothes, caps, no faces seen
function intruders(engine) {
    const look = { model: 'man', suit: '#0b0b0d', skin: '#1c1610', hat: 'cap', tie: '#0b0b0d' };
    const a = new Person('intruder', look);
    const b = new Person('intruder', look);
    a.place({ x: 6.4, z: 1.2, rotation: Math.PI });       // at the drawers (dressing room door)
    b.place({ x: 5.2, z: 3.3, rotation: Math.PI / 2 });   // by the bed, looking at it
    a.play('Walk');
    b.play('Interact');
    for (const p of [a, b]) engine.scene.add(p.root);
    return [a, b];
}

export async function playIntro(engine) {
    skipped = false;
    const film = $('#cine');
    film.classList.remove('d-none');
    $('#cine-skip').onclick = () => { skipped = true; audio.voice(null); };
    $('#cine-skip').focus();
    engine.player.enabled = false;
    // it is the night of the crime: no police yet (no people, no police car), and the room is not a crime scene yet
    engine.setTimeOfDay('night');
    audio.stopGramophone();   // 1 AM: the house is asleep
    engine.torchOn = false;
    const hidden = [...Object.values(engine.people).map((p) => p.root), ...engine.level.crimeScene, engine.level.car];
    for (const object of hidden) object.visible = false;
    const steps = INTRO.filter((s) => s.who);

    // ---- 1. Giza 1927: title, then the villa at night from the street ----
    black(true);
    title(INTRO[0].title);
    audio.startLayer('clock');
    await beat(2200);
    title('');
    dolly(engine, new THREE.Vector3(7, 3.8, 33), new THREE.Vector3(0, 2.2, 23.5), new THREE.Vector3(0, 2, 10), new THREE.Vector3(0, 2.2, 5), 16);
    black(false);
    await line(steps[0]);
    caption('');
    audio.startLayer('drone');
    audio.sfx.engine(4);
    await line(steps[1]);
    caption('');
    await beat(800);

    // ---- 2. 1 AM, the bedroom: two masked shadows and their torches ----
    black(true);
    await beat(900);
    title(INTRO[3].title);
    await beat(2000);
    title('');
    const shadows = intruders(engine);
    const beams = [new THREE.SpotLight('#fff1c8', 25, 9, 0.35, 0.5, 1.5), new THREE.SpotLight('#fff1c8', 18, 9, 0.3, 0.5, 1.5)];
    beams[0].position.set(6.4, 1.5, 1.5);
    beams[1].position.set(7.4, 1.6, 3.4);
    for (const b of beams) engine.scene.add(b, b.target);
    let time = 0;
    dolly(engine, new THREE.Vector3(3.6, 1.55, 5.5), new THREE.Vector3(4.3, 1.5, 4.7), new THREE.Vector3(7, 0.9, 2.4), new THREE.Vector3(6.8, 0.9, 2.0), 10);
    const director = engine.director;
    engine.director = (dt, camera) => {
        director(dt, camera);
        time += dt;
        for (const p of shadows) p.update(dt);
        // the first shadow walks slowly towards the dressing-room door (the jewel drawer)
        shadows[0].root.position.z = Math.max(0.2, shadows[0].root.position.z - dt * 0.35);
        // the torches search the room: one at the drawers, one at the bed
        beams[0].target.position.set(6.2 + Math.sin(time * 2.1) * 0.8, 0.8, -1.5 + Math.cos(time * 1.7) * 0.4);
        beams[1].target.position.set(7.6 + Math.sin(time * 1.3) * 0.7, 0.6, 3 + Math.cos(time * 0.9) * 0.8);
    };
    black(false);
    if (!skipped) audio.sfx.steps(3);
    await beat(1600);
    await line(steps[2]);
    if (!skipped) audio.sfx.glass();
    await beat(1000);
    if (!skipped) audio.sfx.stinger();
    black(true);
    caption('');
    await beat(600);
    for (const b of beams) engine.scene.remove(b, b.target);
    for (const p of shadows) engine.scene.remove(p.root);
    audio.stopAllLayers();
    await beat(1200);

    // ---- 3. dawn: the phone rings for the detective ----
    title(INTRO[5].title);
    if (!skipped) audio.sfx.phone();
    await beat(2400);
    title('');
    await line(steps[3]);

    // ---- end: hand the camera back to the player ----
    engine.director = null;
    engine.setTimeOfDay('day');
    for (const object of hidden) object.visible = true;
    caption('');
    title('');
    audio.voice(null);
    film.classList.add('d-none');
    black(false);
}
