// api.js - every talk with the PHP server lives here (Lecture 09: fetch + async/await)
// Other files never call fetch() directly; they call these functions.

const API = 'api';

// One helper for all requests: sends JSON, reads JSON, turns HTTP errors into exceptions
async function request(path, method = 'GET', body = null) {
    const options = { method, headers: {} };

    if (body !== null) {
        options.headers['Content-Type'] = 'application/json';
        options.body = JSON.stringify(body);
    }

    const res = await fetch(`${API}/${path}`, options);
    const data = await res.json();

    // fetch() does not fail on 404/500 by itself, so we check res.ok (Lecture 09)
    if (!res.ok) {
        throw new Error(data.error || `HTTP ${res.status}`);
    }
    return data;
}

export const api = {
    getCase:        () => request('get_case.php'),
    startGame:      () => request('start_game.php', 'POST', {}),
    // clueId = the clue the player objects with, or 0 = "I believe him"
    checkAnswer:    (questionId, clueId) => request('check_answer.php', 'POST', { question_id: questionId, clue_id: clueId }),
    saveResult:     (accused) => request('save_result.php', 'POST', { accused }),
    getLeaderboard: () => request('leaderboard.php'),
    // paused = true stops the clock on the server, false starts it again
    pauseGame:      (paused) => request('pause_game.php', 'POST', { paused }),
};
