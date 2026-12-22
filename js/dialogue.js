// dialogue.js - face-to-face talks: the name of who is talking, their words, and the
// player's choices. The person stands in front of the player in 3D; while a voice plays,
// small sound bars next to the name move with how loud the voice is.
import * as audio from './audio.js';

// the name shown above each character's words
export const PEOPLE = {
    detective:  { name: 'كمال الأنصاري أفندي' },
    kaissi:     { name: 'محمود فهمي القيسي باشا' },
    sergeant:   { name: 'الشاويش حسنين' },
    caller:     { name: 'عاملة السنترال - على التليفون' },
    elvire:     { name: 'إلفير هانم شيكوريل' },
    moramarco:  { name: 'إدواردو موراماركو - الشوفير' },
    doorman:    { name: 'عم حمادة البواب' },
    christo:    { name: 'أنستي خريستو - الشوفير القديم' },
    jacoel:     { name: 'داريو جاكويل' },
    bishara:    { name: 'يوسف بشارة - تاجر دهب' },
    record:     { name: '📋 محضر القسم' },
    officer:    { name: 'العسكري' },
    narrator:   { name: '' },
    whisper:    { name: 'صوت في الضلمة' },
};

const $ = (selector) => document.querySelector(selector);
let token = 0;

export function open() {
    $('#dialogue').classList.remove('d-none');
}

export function close() {
    token++;
    audio.voice(null);
    $('#dialogue').classList.add('d-none');
    setLevel(0);
}

function setLevel(level) {
    $('#dialogue').style.setProperty('--open', level.toFixed(3));
}

function showPerson(who) {
    const person = PEOPLE[who] ?? { name: who };
    $('#dialogue-name').textContent = person.name;
    $('#dialogue').classList.toggle('is-detective', who === 'detective');
}

// Wait for the player: click, Space, Enter or E
function waitForContinue(myToken) {
    const hint = $('#dialogue-next');
    hint.classList.remove('d-none');
    return new Promise((resolve) => {
        const done = (event) => {
            if (event.type === 'keydown' && !['Space', 'Enter', 'KeyE'].includes(event.code)) return;
            if (event.type === 'keydown') event.preventDefault();
            cleanup();
            resolve();
        };
        const cleanup = () => {
            window.removeEventListener('keydown', done);
            $('#dialogue').removeEventListener('click', done);
            hint.classList.add('d-none');
        };
        // tiny delay: the key that opened the talk must not also skip the first line
        setTimeout(() => {
            if (myToken !== token) return resolve();
            window.addEventListener('keydown', done);
            $('#dialogue').addEventListener('click', done);
        }, 250);
    });
}

// One line: { who, text, voice? }
export async function say(line) {
    const myToken = ++token;
    open();
    $('#dialogue-choices').replaceChildren();
    showPerson(line.who);
    $('#dialogue-text').textContent = line.text;

    const playing = line.voice ? await audio.voice(line.voice) : null;
    if (playing) showVoice(playing, myToken);
    await waitForContinue(myToken);
    if (playing && myToken === token) audio.voice(null);   // skipping a line stops its voice
    setLevel(0);
}

// the sound bars follow the voice loudness
function showVoice(playing, myToken) {
    let smooth = 0;
    let done = false;
    playing.ended.then(() => { done = true; setLevel(0); });
    const frame = () => {
        if (done || myToken !== token) return;
        smooth = smooth * 0.6 + audio.loudness(playing.analyser) * 0.4;
        setLevel(smooth);
        requestAnimationFrame(frame);
    };
    frame();
}

// Show buttons and wait for one. options = [{ label, style? }] -> returns the index
// style adds a CSS class (choice-object = red, choice-believe = green);
// grid = true shows the buttons in two columns (the clue cards).
export function choose(options, { prompt = '', who = 'detective', grid = false } = {}) {
    ++token;
    open();
    showPerson(who);
    $('#dialogue-text').textContent = prompt;
    const list = $('#dialogue-choices');
    list.replaceChildren();
    list.classList.toggle('is-grid', grid);
    return new Promise((resolve) => {
        options.forEach((option, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = 'btn dialogue-choice';
            if (option.style) button.classList.add(option.style);
            button.textContent = `${index + 1}. ${option.label}`;
            button.addEventListener('click', (e) => {
                e.stopPropagation();
                pick(index);
            });
            list.append(button);
        });
        // number keys 1-9 pick an answer (fast on a laptop)
        const onKey = (e) => {
            const n = Number(e.key);
            if (n >= 1 && n <= options.length) pick(n - 1);
        };
        const pick = (index) => {
            window.removeEventListener('keydown', onKey);
            list.replaceChildren();
            resolve(index);
        };
        window.addEventListener('keydown', onKey);
        list.querySelector('button')?.focus({ preventScroll: true });
    });
}

// Play a list of lines one after the other; the person in 3D moves a hand while talking
export async function run(lines, { actor = null } = {}) {
    for (const line of lines) {
        if (line.who !== 'detective') actor?.gesture('Interact');
        await say(line);
    }
}
