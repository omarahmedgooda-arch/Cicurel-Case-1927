// ui.js - functions that draw things on the page (DOM, Lecture 08).
// They receive data and update the HTML. They never talk to the server.
// We always use textContent (not innerHTML) for data, so text from the database can't inject HTML.

const $ = (selector) => document.querySelector(selector);

// Show one screen (start / game / end) and hide the others
export function showScreen(id) {
    document.querySelectorAll('.screen').forEach((screen) => {
        screen.classList.toggle('d-none', screen.id !== id);
    });
    window.scrollTo(0, 0);
}

// Seconds -> "MM:SS"
export function renderTimer(secondsLeft) {
    const minutes = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
    const seconds = String(secondsLeft % 60).padStart(2, '0');
    const timer = $('#timer');
    timer.textContent = `${minutes}:${seconds}`;
    timer.classList.toggle('danger', secondsLeft <= 60);   // last minute = red
}

export function renderScore(score) {
    $('#score').textContent = score;
}

// Bootstrap progress bar: clues found / total
export function renderProgress(found, total) {
    const percent = total === 0 ? 0 : Math.round((found / total) * 100);
    $('#clues-bar').style.width = `${percent}%`;
    $('#clues-count').textContent = `${found} من ${total}`;
    const bar = $('#clues-bar').parentElement;
    bar.setAttribute('aria-valuenow', percent);
}

// The notebook: one line per clue found (title, where, what it says)
export function renderNotebook(clues) {
    const list = $('#clue-list');
    list.replaceChildren();

    if (clues.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'clue-empty';
        empty.textContent = 'لسه مفيش أدلة.';
        list.append(empty);
        return;
    }

    clues.forEach((clue) => {
        const item = document.createElement('li');
        const title = document.createElement('strong');
        title.textContent = `${clue.title} (${clue.place}): `;
        item.append(title, clue.clue_text);
        list.append(item);
    });
}

// The suspects already questioned: what each one said, what he said after, and where he went
export function renderStatements(statements) {
    const list = $('#statement-list');
    list.replaceChildren();
    if (statements.length === 0) {
        const empty = document.createElement('li');
        empty.className = 'clue-empty';
        empty.textContent = 'لسه محدش اتحقق معاه.';
        list.append(empty);
        return;
    }
    statements.forEach((s) => {
        const item = document.createElement('li');
        const name = document.createElement('strong');
        name.textContent = `${s.name} (${s.jailed ? 'الحجز' : 'روّح'}): `;
        item.append(name, `قال «${s.claim}». بعد المواجهة: «${s.reply}»`);
        list.append(item);
    });
}

// Contradictions file: only the ones discovered so far
export function renderContradictions(contradictions) {
    const box = $('#contradictions-list');
    box.replaceChildren();
    $('#contradictions-badge').textContent = contradictions.length;

    if (contradictions.length === 0) {
        const empty = document.createElement('p');
        empty.textContent = 'لسه ملقتش تناقضات في الملف.';
        box.append(empty);
        return;
    }

    contradictions.forEach((item) => {
        const card = document.createElement('article');
        card.className = 'contradiction';

        const topic = document.createElement('h3');
        topic.className = 'tw:text-lg fw-bold tw:m-0';
        topic.textContent = item.topic;

        const versions = document.createElement('p');
        versions.className = 'tw:m-0';
        versions.textContent = `${item.version_a} (${item.source_a})  ⟷  ${item.version_b} (${item.source_b})`;

        card.append(topic, versions);
        box.append(card);
    });
}

export function renderStory(story) {
    $('#story-title').textContent = story.title;
    $('#story-text').textContent = story.text;
}

export function renderEnd(result, accusationLine) {
    $('#end-score').textContent = result.score;
    $('#end-correct').textContent = `${result.correct_answers} من ${result.total_questions}`;
    $('#end-rank').textContent = result.rank_title;
    $('#end-rank-comment').textContent = result.rank_comment;
    $('#end-accusation').textContent = accusationLine;
    $('#final-scene').classList.add('d-none');
    $('#after-days').classList.remove('d-none');
}

export function renderLeaderboard(rows) {
    const body = $('#leaderboard-body');
    body.replaceChildren();
    rows.forEach((row, index) => {
        const tr = document.createElement('tr');
        const date = new Date(row.created_at.replace(' ', 'T')).toLocaleDateString('ar-EG');
        [index + 1, row.score, row.rank_title, date].forEach((value) => {
            const td = document.createElement('td');
            td.textContent = value;
            tr.append(td);
        });
        body.append(tr);
    });
}

// Fisher-Yates shuffle: every order has the same chance
export function shuffle(array) {
    for (let i = array.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [array[i], array[j]] = [array[j], array[i]];
    }
}

// ---------- HUD on top of the 3D world ----------
export function renderObjective(text) {
    $('#objective').textContent = text;
}

export function renderArea(text) {
    $('#area-name').textContent = text;
}

// "E - talk to ..." under the crosshair
export function renderPrompt(text) {
    const prompt = $('#prompt');
    prompt.textContent = text;
    prompt.classList.toggle('d-none', !text);
    $('#act-button').classList.toggle('d-none', !text || !matchMedia('(pointer: coarse)').matches);
}

// A short line from the detective (observation mode), fades out by itself
let toastTimer = null;
export function toast(text, seconds = 4) {
    const line = $('#toast');
    line.textContent = `«${text}»`;
    line.classList.remove('d-none');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => line.classList.add('d-none'), seconds * 1000);
}

export function setLoading(isLoading) {
    $('#loading').classList.toggle('d-none', !isLoading);
}
