// main.js - the game itself: it connects the 3D world (js/game), the talks (dialogue.js),
// the story (story.js) and the server (api.js).
// Pattern from Lecture 08: keep the state in one object -> change it -> render the HUD.
//
// Flow: start -> intro film -> Kaissi Pasha briefs you at the villa gate
// -> ACT 1: walk around the villa and collect the 6 clues (objects + 2 witnesses)
// -> the police car takes you to the Giza police station
// -> ACT 2: the interrogation room. Each suspect makes ONE claim (from MySQL):
//    if it is a lie, object with the clue that breaks it (an officer locks him in the cell);
//    if it is true, believe him (he goes home)
// -> final accusation -> end screen (result saved in MySQL).

import { api } from './api.js';
import * as audio from './audio.js';
import * as ui from './ui.js';
import * as dialogue from './dialogue.js';
import { PEOPLE } from './dialogue.js';
import { playIntro } from './intro.js';
import { Engine, webglAvailable } from './game/engine.js';
import {
    BRIEFING, WITNESS_LINES, OBSERVATIONS, OFFICER_LINE, STATION_INTRO, SUSPECT_INTROS, JAIL_REASONS,
    WRONG_CLUE, WRONG_BELIEF, BEFORE_ACCUSE, CONTRADICTION_AFTER, TIME_UP, ACCUSATION_LINES, FINAL_LINE,
} from './story.js';

const $ = (selector) => document.querySelector(selector);
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

// Bootstrap JS is loaded with a normal <script>, so it lives on window
const { Modal } = window.bootstrap;
const storyModal = Modal.getOrCreateInstance('#story-modal');
const notebookModal = Modal.getOrCreateInstance('#notebook-modal');
const accuseModal = Modal.getOrCreateInstance('#accuse-modal');
const guideModal = Modal.getOrCreateInstance('#guide-modal');

const VILLA_PEOPLE = ['kaissi', 'elvire', 'doorman', 'officer'];

let engine = null;
let state = null;
let firstGame = true;

// ---------------------------------------------------------------
// Game state: the truth. The HUD is only a picture of it.
// ---------------------------------------------------------------
function newState(caseData, timeLeft) {
    return {
        caseData,                    // clues, questions, contradictions (from MySQL)
        level: 'villa',
        found: [],                   // clues in the notebook (objects from caseData.clues)
        solved: new Set(),           // ids of the suspects the player read right
        statements: [],              // what each questioned suspect said (shown in the notebook)
        contradictions: [],
        score: 0,
        timeLeft,
        timerId: null,
        mode: 'menu',                // 'walk' | 'talk' | 'menu'
        busy: false,                 // blocks double actions while waiting for the server
        finished: false,
    };
}

const villaClues = () => state.caseData.clues.filter((c) => c.source === 'villa');
const missingVillaClues = () => villaClues().filter((c) => !hasClue(c.code));
const hasClue = (code) => state.found.some((c) => c.code === code);
const clueByCode = (code) => state.caseData.clues.find((c) => c.code === code);
const canAccuse = () => state.solved.size === state.caseData.questions.length || state.timeLeft === 0;

// walk = the player moves; talk/menu = the player stands still and the mouse is free
function setMode(mode) {
    state.mode = mode;
    engine.player.enabled = mode === 'walk';
    if (mode !== 'walk') engine.player.unlockMouse();
    $('#click-to-play').classList.add('d-none');
    if (mode !== 'walk') ui.renderPrompt('');
}

// ---------------------------------------------------------------
// Start
// ---------------------------------------------------------------
async function startGame() {
    audio.init();   // browsers allow sound only after a click
    $('#start-error').classList.add('d-none');
    if (!webglAvailable()) {
        showStartError('الجهاز ده مش بيدعم الـ 3D (WebGL). جرّب متصفح Chrome أو Edge.');
        return;
    }
    try {
        ui.showScreen('screen-game');
        ui.setLoading(true);
        if (!engine) {
            engine = new Engine($('#world'));
            engine.onFocus = showFocus;
            engine.onArea = (area) => ui.renderArea(area?.label ?? '');
            await engine.loadAssets();
        }
        // one request after the other: both touch the PHP session cookie
        const start = await api.startGame();
        const caseData = await api.getCase();
        clearInterval(state?.timerId);
        state = newState(caseData, start.time_left);
        enterLevel('villa');
        setMode('menu');
        ui.setLoading(false);
        renderAll();
        ui.renderTimer(state.timeLeft);

        if (firstGame) {
            firstGame = false;
            await playIntro(engine);
            engine.player.placeAt(engine.level.spawn, engine.level);
            startAmbience('villa');
        }
        await briefing();
        await showGuide();

        // the film and the briefing took time: ask the server for a fresh clock
        const fresh = await api.startGame();
        state.timeLeft = fresh.time_left;
        ui.renderTimer(state.timeLeft);
        startTimer();
        play();
    } catch (error) {
        ui.setLoading(false);
        ui.showScreen('screen-start');
        showStartError(`حصلت مشكلة في الاتصال بالسيرفر (${error.message}). اتأكد إن السيرفر شغال وجرّب تاني.`);
        console.error(error);
    }
}

function showStartError(text) {
    $('#start-error').textContent = text;
    $('#start-error').classList.remove('d-none');
}

// Kaissi Pasha meets the player at the gate, face to face (3 short voiced lines)
async function briefing() {
    setMode('talk');
    const kaissi = engine.people.kaissi;
    kaissi.lookAt(engine.camera.position);
    await engine.lookAtSmooth(kaissi.headPosition(), 0.8);
    await dialogue.run(BRIEFING, { actor: kaissi });
    dialogue.close();
    kaissi.lookAt(null);
}

// "How to play" + the old words: once after the briefing (it can be opened again with ❓)
function showGuide() {
    setMode('menu');
    guideModal.show();
    return new Promise((resolve) => {
        $('#guide-modal').addEventListener('hidden.bs.modal', resolve, { once: true });
    });
}

// Back to walking (after a talk, a modal or the start)
function play() {
    if (state.finished || state.level !== 'villa') return;
    setMode('walk');
    renderAll();
    if (engine.player.isTouch) return;
    // try to take the mouse again right away (works because the player just pressed a key);
    // if the browser says no, show the "click here" button
    engine.player.lockMouse();
    setTimeout(() => {
        if (state.mode === 'walk' && !document.pointerLockElement) $('#click-to-play').classList.remove('d-none');
    }, 400);
}

// ---------------------------------------------------------------
// HUD
// ---------------------------------------------------------------
function renderAll() {
    ui.renderScore(state.score);
    ui.renderProgress(state.found.length, state.caseData.clues.length);
    ui.renderNotebook(state.found);
    ui.renderStatements(state.statements);
    ui.renderContradictions(state.contradictions);
    ui.renderObjective(objective());
    $('#accuse-button').disabled = !canAccuse() || state.finished;
}

// "What should I do now?" - always visible, so the player is never lost
function objective() {
    if (canAccuse()) return 'قول مين اللي مسك السكينة: زرار ⚖️ الاتهام';
    if (state.level === 'station') return 'اسمع كل متهم: الكداب على الحجز بالدليل، والصادق سيبه يمشي';
    const missing = missingVillaClues();
    if (missing.length === 0) return 'اركب عربية البوليس اللي برة باب الفيلا: رايحين قسم الجيزة';
    return `دوّر على الدليل اللي بعده في: ${missing[0].place}`;
}

// "E - ..." under the crosshair, for the thing the player looks at
function showFocus(info) {
    if (!info || state?.mode !== 'walk') return ui.renderPrompt('');
    const verbs = {
        npc: `اتكلم مع ${PEOPLE[info.id]?.name ?? ''}`,
        evidence: `افحص ${info.label}`,
        inspect: `بص على ${info.label}`,
        car: 'اركب عربية البوليس لقسم الجيزة',
        gramophone: 'اقفل الجرامافون',
    };
    ui.renderPrompt(`E - ${verbs[info.kind]}`);
}

// ---------------------------------------------------------------
// Timer (the server also counts the time; this one is for the screen)
// ---------------------------------------------------------------
function startTimer() {
    clearInterval(state.timerId);
    state.timerId = setInterval(() => {
        state.timeLeft = Math.max(0, state.timeLeft - 1);
        ui.renderTimer(state.timeLeft);
        if (state.timeLeft === 60) audio.startLayer('heartbeat');
        if (state.timeLeft === 0) {
            clearInterval(state.timerId);
            timeUp();
        }
    }, 1000);
}

function timeUp() {
    if (state.finished) return;
    dialogue.close();
    notebookModal.hide();
    renderAll();
    showStory(TIME_UP, () => accuseModal.show());
}

// ---------------------------------------------------------------
// ACT 1 - the villa: pressing E on something
// ---------------------------------------------------------------
async function interact() {
    if (state?.mode !== 'walk' || state.busy) return;
    const target = engine.focus;
    if (!target) return;
    const info = target.userData.interact;

    if (info.kind === 'inspect') {
        if (OBSERVATIONS[info.id]) remark(OBSERVATIONS[info.id], `obs_${info.id}`);
        else ui.toast(info.label);
    } else if (info.kind === 'evidence') {
        collectClue(info.id);
    } else if (info.kind === 'npc') {
        await talkTo(info, engine.personOf(target));
    } else if (info.kind === 'car') {
        await driveToStation();
    } else if (info.kind === 'gramophone') {
        switchOffGramophone(info);
    }
}

// A clue object: the detective's one-line observation, and the clue goes in the notebook
function collectClue(code) {
    const clue = clueByCode(code);
    if (!clue) return;
    if (hasClue(code)) {
        ui.toast(`${clue.title}: اتسجل في النوتة خلاص.`);
        return;
    }
    addClue(clue);
    remark(`${clue.observation}  ✚ ${clue.title}`, `obs_${code}`, 5);
}

// A short spoken remark: the text at the bottom of the screen + its voice file.
// Voice ids follow the thing's id (obs_knot, obs_window...), so MySQL needs no new column.
function remark(text, voiceId, seconds = 4) {
    ui.toast(text, seconds);
    audio.voice(voiceId);
}

function addClue(clue) {
    state.found.push(clue);
    audio.sfx.right();
    discoverContradictions({ clue: clue.code });
    renderAll();
}

// A witness in the villa says ONE voiced line. Kaissi only reminds you what to do.
async function talkTo(info, person) {
    if (info.id === 'kaissi') {
        ui.toast(objective(), 5);
        return;
    }
    if (info.id === 'officer') {
        await officerTalk(person);
        return;
    }
    const line = WITNESS_LINES[info.id];
    if (!line) return;
    if (hasClue(info.id)) {
        ui.toast(`${clueByCode(info.id).title}: اتسجلت في النوتة خلاص.`);
        return;
    }
    setMode('talk');
    person?.lookAt(engine.camera.position);
    if (person) await engine.lookAtSmooth(person.headPosition(), 0.45);
    person?.gesture('Interact');
    await dialogue.say(line);
    dialogue.close();
    person?.lookAt(null);
    addClue(clueByCode(info.id));
    ui.toast(`✚ ${clueByCode(info.id).title}`);
    play();
}

// The officer stops his walk, turns to the player, says what he knows, then goes back to guarding
async function officerTalk(officer) {
    setMode('talk');
    officer.talking = true;
    officer.stop();
    officer.lookAt(engine.camera.position);
    await engine.lookAtSmooth(officer.headPosition(), 0.45);
    await dialogue.say(OFFICER_LINE);
    dialogue.close();
    officer.lookAt(null);
    officer.talking = false;
    play();
}

// Every disputed fact appears once, after a clue or after a suspect
function discoverContradictions(event) {
    Object.entries(CONTRADICTION_AFTER).forEach(([id, when]) => {
        const matches = (event.clue && when.clue === event.clue) || (event.question && when.question === event.question);
        if (!matches) return;
        const item = state.caseData.contradictions.find((c) => c.id === Number(id));
        if (item && !state.contradictions.includes(item)) {
            state.contradictions.push(item);
        }
    });
}

// ---------------------------------------------------------------
// The police car: villa -> police station (only when all the villa clues are found)
// ---------------------------------------------------------------
async function driveToStation() {
    const missing = missingVillaClues();
    if (missing.length > 0) {
        ui.toast(`لسه فيه أدلة في الفيلا... واحد منهم في ${missing[0].place}.`);
        return;
    }
    setMode('menu');
    $('#fade').classList.add('show');
    audio.sfx.engine(3);
    await wait(900);
    enterLevel('station');
    await wait(500);
    $('#fade').classList.remove('show');
    await interrogationRoom();
}

function enterLevel(name) {
    state.level = name;
    engine.showLevel(name, name === 'villa' ? VILLA_PEOPLE : ['sergeant']);
    if (name === 'villa') engine.people.officer.patrol(engine.level.officerRoute);
    engine.setTimeOfDay('day');
    $('#torch-button').setAttribute('aria-pressed', engine.torchOn);
    startAmbience(name);
    renderAll();
}

// Quiet and tense: a low drone everywhere. In the villa: the wall clock, and the old song
// on the gramophone (until the player switches it off).
function startAmbience(levelName) {
    audio.stopAllLayers();
    audio.startLayer('drone');
    if (levelName === 'villa') {
        audio.startLayer('clock');
        if (!gramophoneOff) audio.startGramophone();
    } else {
        audio.stopGramophone();
    }
}

// Switched off once = off for the rest of the game (it never starts again)
let gramophoneOff = false;
function switchOffGramophone(info) {
    gramophoneOff = true;
    audio.stopGramophone();
    audio.sfx.stamp();
    info.kind = 'inspect';
    info.label = 'الجرامافون (مقفول)';
    ui.toast('سكت الجرامافون. كده أحسن، عشان أعرف أفكر.');
}

// The song is heard ONLY right next to the gramophone (closer than 3 metres); silent elsewhere
const GRAMOPHONE_RANGE = 3;
setInterval(() => {
    if (!state || gramophoneOff || state.level !== 'villa' || !engine.level.gramophone) return;
    const distance = engine.camera.position.distanceTo(engine.level.gramophone.position);
    const nearness = Math.max(0, 1 - distance / GRAMOPHONE_RANGE);   // 1 = touching it, 0 = 3 m away
    audio.setGramophoneVolume(0.12 * nearness);
}, 250);

// ---------------------------------------------------------------
// ACT 2 - the interrogation room. The questions come from MySQL (one claim per suspect).
// ---------------------------------------------------------------
async function interrogationRoom() {
    setMode('talk');
    const sergeant = engine.people.sergeant;
    await engine.lookAtSmooth(sergeant.headPosition(), 0.6);
    sergeant.gesture('Interact');
    await dialogue.say(STATION_INTRO);

    for (const question of state.caseData.questions) {
        if (state.finished || state.timeLeft === 0) return;
        await interrogate(question);
    }
    if (state.finished || state.timeLeft === 0) return;
    await engine.lookAtSmooth(sergeant.headPosition(), 0.6);
    sergeant.gesture('Interact');
    await dialogue.say(BEFORE_ACCUSE);
    dialogue.close();
    renderAll();
    accuseModal.show();
}

// One suspect: he walks in, the sergeant says who he is, he says his claim, the player decides
async function interrogate(question) {
    const code = question.suspect_code;
    const suspect = engine.addPerson(code, 'suspect');
    const spot = engine.level.spots.suspect;
    suspect.place({ ...engine.level.exit, rotation: Math.PI });
    const walkIn = suspect.walkTo([{ x: -1.3, z: 1.2 }, { x: -1.2, z: -1.3 }, spot]);

    const sergeant = engine.people.sergeant;
    await engine.lookAtSmooth(sergeant.headPosition(), 0.5);
    sergeant.gesture('Interact');
    if (SUSPECT_INTROS[code]) await dialogue.say(SUSPECT_INTROS[code]);
    await walkIn;
    suspect.homeRotation = spot.rotation;
    suspect.lookAt(engine.camera.position);
    await engine.lookAtSmooth(suspect.headPosition(), 0.6);
    suspect.gesture('Interact');
    await dialogue.say({ who: code, voice: question.statement_voice, text: question.statement });

    let believed = false;
    while (!state.solved.has(question.id) && !state.finished && state.timeLeft > 0) {
        const move = await dialogue.choose([
            { label: '🔒 خدوه على الحجز', style: 'choice-object' },
            { label: '🚶 سيبوه يمشي', style: 'choice-believe' },
        ], { who: code, prompt: question.statement });

        if (move === 0) {
            const clueId = await pickClue(question);
            if (clueId === null) continue;            // "back": think again
            await answer(question, clueId, suspect);
        } else {
            believed = await answer(question, 0, suspect);
        }
    }
    if (!state.solved.has(question.id)) {             // the time ran out
        engine.removePerson('suspect');
        return;
    }
    suspect.lookAt(null);
    if (believed) await goHome(code, suspect);
    else await sendToCell(code, suspect);
}

// A liar: an officer comes in and locks him in the cell, and the police record says why
async function sendToCell(code, suspect) {
    const level = engine.level;
    const place = level.cellPlaces[Object.keys(engine.people).filter((id) => id.startsWith('jailed_')).length] ?? level.cellPlaces[0];
    const officer = engine.addPerson('escort', 'officer');   // another soldier, not the one in the villa
    level.setCellDoor(true);
    engine.lookAtPoint(-1.0, 1.1, -0.4, 0.8);
    await officer.walkTo([{ x: -1.5, z: 1.4 }, { x: -1.05, z: -0.85 }]);
    audio.sfx.stinger();

    const record = dialogue.say(JAIL_REASONS[code]);
    await Promise.all([
        suspect.walkTo([{ x: -1.2, z: -1.3 }, level.cellDoorOutside, level.cellDoorInside, place], 1.1),
        wait(600).then(() => officer.walkTo([{ x: -1.3, z: -0.4 }, { x: -1.45, z: 1.1 }], 1.1)),
    ]);
    suspect.homeRotation = Math.PI / 2;   // inside the cell, looking at the room
    level.setCellDoor(false);
    audio.sfx.stamp();                    // the iron door shuts
    engine.renamePerson('suspect', `jailed_${code}`);
    await Promise.all([record, officer.walkTo([level.exit]).then(() => engine.removePerson('officer'))]);
    await engine.lookAtPoint(0, 1.45, -1.15, 0.5);
}

// The one who told the truth walks out of the station
async function goHome(code, suspect) {
    const record = dialogue.say(JAIL_REASONS[code]);
    await Promise.all([record, suspect.walkTo([{ x: -1.2, z: -1.3 }, { x: -1.3, z: 1.2 }, engine.level.exit])]);
    engine.removePerson('suspect');
}

// The clue cards: every clue in the notebook is a button (two columns).
// They are shuffled, so the right card is never always in the same place.
async function pickClue(question) {
    const options = state.found.map((clue) => ({ label: clue.title, id: Number(clue.id) }));
    ui.shuffle(options);
    options.push({ label: '↩ رجوع', style: 'choice-back', id: null });
    const picked = await dialogue.choose(options, {
        who: 'detective', grid: true, prompt: `أنهي دليل بيكدّب ${PEOPLE[question.suspect_code]?.name ?? ''}؟`,
    });
    return options[picked].id;   // null = "back"
}

// Ask PHP if the move is right (the right answers never reach the browser). true = right move
async function answer(question, clueId, suspect) {
    if (state.busy) return false;
    state.busy = true;
    try {
        const result = await api.checkAnswer(question.id, clueId);
        state.timeLeft = result.time_left;    // stay in sync with the server clock (penalties)
        ui.renderTimer(state.timeLeft);

        if (!result.correct) {
            audio.sfx.wrong();
            const wrong = clueId === 0 ? WRONG_BELIEF : WRONG_CLUE;
            remark(wrong.text, wrong.voice);
            return false;
        }

        audio.sfx.right();
        state.solved.add(question.id);
        state.score += result.points;
        renderAll();
        suspect.gesture(clueId === 0 ? 'Interact' : 'HitRecieve');
        await dialogue.say({ who: question.suspect_code, voice: result.reply_voice, text: result.reply_text });
        state.statements.push({
            name: PEOPLE[question.suspect_code]?.name ?? question.suspect_name,
            claim: question.statement,
            reply: result.reply_text,
            jailed: clueId !== 0,
        });
        if (result.reward_clue) {
            addClue(state.caseData.clues.find((c) => Number(c.id) === result.reward_clue.id));
            ui.toast(`دليل جديد في النوتة: ${result.reward_clue.title} (+${result.points})`, 4);
        } else {
            ui.toast(`+${result.points}`, 2);
        }
        discoverContradictions({ question: Number(question.id) });
        renderAll();
        return true;
    } catch (error) {
        ui.toast(`مشكلة في الاتصال بالسيرفر: ${error.message}`);
        console.error(error);
        await wait(1500);
        return false;
    } finally {
        state.busy = false;
    }
}

// ---------------------------------------------------------------
// Story moments (Bootstrap shows one modal at a time)
// ---------------------------------------------------------------
function showStory(story, afterClose = null) {
    if (state.mode === 'walk') setMode('menu');
    audio.sfx.stinger();
    if (story.voice) audio.voice(story.voice);
    ui.renderStory(story);
    storyModal.show();
    $('#story-modal').addEventListener('hidden.bs.modal', () => {
        audio.voice(null);
        if (afterClose) afterClose();
    }, { once: true });
}

// Any Bootstrap modal open = stop walking; all closed = walk again (villa only).
// We count them because one modal can open another (story -> accusation) while it closes.
let openModals = 0;
document.addEventListener('show.bs.modal', () => {
    openModals++;
    if (state && state.mode === 'walk') setMode('menu');
});
document.addEventListener('hidden.bs.modal', () => {
    openModals = Math.max(0, openModals - 1);
    if (!state || state.finished || openModals > 0) return;
    if (state.mode === 'menu' && !$('#fade').classList.contains('show')) play();
});

// ---------------------------------------------------------------
// The end
// ---------------------------------------------------------------
async function accuse(accused) {
    if (state.busy || state.finished) return;
    state.busy = true;
    try {
        const result = await api.saveResult(accused);
        state.finished = true;
        clearInterval(state.timerId);
        dialogue.close();
        setMode('menu');
        accuseModal.hide();
        audio.stopAllLayers();
        audio.stopGramophone();
        audio.sfx.stamp();
        ui.renderEnd(result, ACCUSATION_LINES[accused].text);
        ui.showScreen('screen-end');
        audio.voice(ACCUSATION_LINES[accused].voice);
        const board = await api.getLeaderboard();
        ui.renderLeaderboard(board.leaderboard);
    } catch (error) {
        ui.toast(`مشكلة في الاتصال بالسيرفر: ${error.message}`);
        console.error(error);
    } finally {
        state.busy = false;
    }
}

// ---------------------------------------------------------------
// Events (wired once)
// ---------------------------------------------------------------
$('#start-button').addEventListener('click', startGame);
$('#play-again').addEventListener('click', startGame);

window.addEventListener('keydown', (event) => {
    if (!state || state.finished) return;
    if (event.code === 'KeyE' && state.mode === 'walk') interact();
    if (event.code === 'KeyN' && (state.mode === 'walk' || document.querySelector('#notebook-modal.show'))) notebookModal.toggle();
    if (event.code === 'KeyF') toggleTorch();
});

// desktop: click the 3D view = take the mouse; when the mouse is already taken, click = E
$('#world').addEventListener('click', (event) => {
    if (!state || state.mode !== 'walk' || event.target.closest('button, .dialogue')) return;
    if (document.pointerLockElement) interact();
    else engine.player.lockMouse();
});
$('#click-to-play').addEventListener('click', () => engine.player.lockMouse());
$('#act-button').addEventListener('click', interact);

document.addEventListener('pointerlockchange', () => {
    const locked = Boolean(document.pointerLockElement);
    const showHint = !locked && state?.mode === 'walk' && !engine.player.isTouch;
    $('#click-to-play').classList.toggle('d-none', !showHint);
});

function toggleTorch() {
    engine.torchOn = !engine.torchOn;
    $('#torch-button').setAttribute('aria-pressed', engine.torchOn);
}
$('#torch-button').addEventListener('click', toggleTorch);

$('#mute-button').addEventListener('click', (event) => {
    const muted = audio.toggleMute();
    event.currentTarget.textContent = muted ? '🔇' : '🔊';
    event.currentTarget.setAttribute('aria-pressed', muted);
});

document.querySelectorAll('#accuse-options [data-accused]').forEach((button) => {
    button.addEventListener('click', () => accuse(button.dataset.accused));
});

$('#after-days').addEventListener('click', (event) => {
    event.currentTarget.classList.add('d-none');
    $('#final-scene').classList.remove('d-none');
    $('#final-scene').scrollIntoView({ behavior: 'smooth', block: 'center' });
    audio.startLayer('heartbeat');
    audio.voice(FINAL_LINE.voice);
    setTimeout(() => audio.stopLayer('heartbeat'), 8000);
});

// Read-only access for the automatic browser tests
export const debug = {
    get engine() { return engine; },
    get state() { return state; },
};
