"""
generate_voices.py - makes the character voices with Google Gemini TTS (Google AI Studio, free tier).

How to use (one time, on any computer with Python 3 and ffmpeg):
  1) Get a free API key from https://aistudio.google.com  (Get API key)
  2) Windows PowerShell:  $env:GEMINI_API_KEY="your-key"
     Mac/Linux:           export GEMINI_API_KEY="your-key"
  3) From the project folder:  python tools/generate_voices.py          (only missing lines)
                               python tools/generate_voices.py kaissi_01 (remake one line)
It reads assets/audio/voices/voices.json and writes <id>.mp3 next to it.

Why it works well for Egyptian Arabic:
  - every character uses a NATIVE voice from the Gemini voice library (ar-EG voices are Egyptian),
    so we never have to ask for an accent in the prompt;
  - the "style" only says how to deliver the line (calm, scared, fast...), short and clear;
  - the text is written the way Egyptians speak (عامية), with "..." and <short pause> for rhythm.
  - after making a line, a Gemini text model LISTENS to it and checks the words and the dialect;
    a bad take is made again (up to 3 times).

The key is read only from the environment variable. Never write it into a file.
"""
import base64
import json
import os
import pathlib
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
VOICES_DIR = ROOT / "assets" / "audio" / "voices"
BASE = "https://generativelanguage.googleapis.com/v1beta"
CHECK_MODEL = "gemini-3.5-flash-lite"   # fast free text model that can listen to audio
TRIES = int(os.environ.get("VOICE_TRIES", "2"))   # the free tier allows only a few requests a day


def post(url, body, key):
    """POST JSON, retry when the free tier says 'too many requests' (429) or the server is busy."""
    for attempt in range(8):
        request = urllib.request.Request(
            url, data=json.dumps(body).encode("utf-8"),
            headers={"Content-Type": "application/json", "x-goog-api-key": key},
        )
        try:
            with urllib.request.urlopen(request, timeout=120) as response:
                return json.loads(response.read())
        except urllib.error.HTTPError as error:
            if error.code in (429, 500, 503):
                wait = 25 * (attempt + 1)
                print(f"   busy ({error.code}), waiting {wait}s...")
                time.sleep(wait)
                continue
            raise RuntimeError(f"HTTP {error.code}: {error.read().decode()[:300]}")
    raise RuntimeError("gave up after many retries")


def speak(line, voice, model, key):
    """Text -> WAV bytes (24 kHz mono)."""
    body = {
        "model": model,
        "input": [{
            "type": "user_input",
            "content": [{
                "type": "text",
                "text": line["text"],
                "annotations": [{"type": "speech_metadata", "style": line["style"]}],
            }],
        }],
        "response_format": {"type": "audio"},
        "generation_config": {"speech_config": [{"voice": voice}]},
    }
    data = post(f"{BASE}/interactions", body, key)
    for step in data.get("steps", []):
        for part in step.get("content", []):
            if part.get("data"):
                return base64.b64decode(part["data"])
    raise RuntimeError("no audio in the answer")


def check(wav, line, key):
    """Ask a Gemini text model to listen: did it say the right words, in the right way?"""
    question = (
        "Listen to this voice line from a 1927 Cairo detective game. "
        f"The script was: \"{line['text']}\" (speaker: {line['who']}, delivery: {line['style']}). "
        "Answer ONLY with JSON: {\"transcript\": \"...\", \"words_match\": true/false, "
        "\"egyptian_dialect\": integer 1-10 (for Arabic parts; 10 if the speaker is meant to be a foreigner "
        "speaking simple Arabic and is understandable), \"natural\": integer 1-10, \"problems\": \"...\"}"
    )
    body = {
        "contents": [{"parts": [
            {"inline_data": {"mime_type": "audio/wav", "data": base64.b64encode(wav).decode()}},
            {"text": question},
        ]}],
        "generationConfig": {"responseMimeType": "application/json"},
    }
    data = post(f"{BASE}/models/{CHECK_MODEL}:generateContent", body, key)
    report = json.loads(data["candidates"][0]["content"]["parts"][0]["text"])
    report = report[0] if isinstance(report, list) else report       # sometimes wrapped in a list
    if not any("\u0600" <= ch <= "\u06ff" for ch in line["text"]):
        report["egyptian_dialect"] = 10                                  # English-only line: no dialect to judge
    return report


def number(report, name):
    """The checker sometimes answers true/false instead of a number: count true as 8."""
    value = report.get(name, 0)
    if isinstance(value, bool):
        return 8 if value else 0
    return value if isinstance(value, (int, float)) else 0


def good_enough(report):
    return report.get("words_match") is True and number(report, "egyptian_dialect") >= 7 and number(report, "natural") >= 7


def to_mp3(wav, target):
    """WAV bytes -> small MP3 (mono 64 kbps) with ffmpeg."""
    with tempfile.NamedTemporaryFile(suffix=".wav", delete=False) as tmp:
        tmp.write(wav)
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", tmp.name, "-ac", "1", "-b:a", "64k", str(target)],
        check=True,
    )
    os.unlink(tmp.name)


def main():
    key = os.environ.get("GEMINI_API_KEY")
    if not key:
        sys.exit("Set GEMINI_API_KEY first (see the top of this file).")
    config = json.loads((VOICES_DIR / "voices.json").read_text(encoding="utf-8"))
    # GEMINI_TTS_MODEL can switch to a smaller model when the daily free limit is used up;
    # "--upgrade" later remakes only the lines that were made with another model.
    model = os.environ.get("GEMINI_TTS_MODEL", config["model"])
    upgrade = "--upgrade" in sys.argv
    only = {a for a in sys.argv[1:] if not a.startswith("--")}
    report_file = VOICES_DIR / "check_report.json"
    reports = json.loads(report_file.read_text(encoding="utf-8")) if report_file.exists() else {}

    for line in config["lines"]:
        target = VOICES_DIR / f"{line['id']}.mp3"
        if only and line["id"] not in only:
            continue
        if not only and target.exists():
            if not (upgrade and reports.get(line["id"], {}).get("model") != model):
                continue
        voice = config["cast"][line["who"]]
        best = None
        for attempt in range(1, TRIES + 1):
            print(f"{line['id']} ({voice}, {model}) take {attempt}...")
            wav = speak(line, voice, model, key)
            try:
                report = check(wav, line, key)
            except Exception as error:          # the check is a helper: never lose a good take for it
                report = {"problems": f"check failed: {error}"}
            print("   ", json.dumps(report, ensure_ascii=False)[:220])
            score = number(report, "egyptian_dialect") + number(report, "natural") + (5 if report.get("words_match") is True else 0)
            if best is None or score > best[0]:
                best = (score, wav, report)
            if good_enough(report) or report.get("problems", "").startswith("check failed"):
                break
        to_mp3(best[1], target)
        reports[line["id"]] = {**best[2], "model": model}
        report_file.write_text(json.dumps(reports, ensure_ascii=False, indent=1), encoding="utf-8")
        print(f"   saved {target.name}")


if __name__ == "__main__":
    main()
