# /// script
# requires-python = ">=3.11"
# dependencies = ["edge-tts==7.3.1", "imageio-ffmpeg==0.8.0"]
# ///
"""Synthesize narration and align original captions to service WordBoundary events."""
import asyncio
import html
import json
from pathlib import Path
import subprocess
import wave
import edge_tts
import imageio_ffmpeg

OUT = Path(__file__).resolve().parents[1] / "public" / "media"
STORY = json.loads((OUT / "story.json").read_text())
VOICE = "zh-CN-YunxiNeural"
RATE = "+14%"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()


def spoken(text):
    for before, after in [("beforeModel", "before model"), ("afterModel", "after model"),
                          ("wrapToolCall", "wrap tool call"), ("read_file", "read file"),
                          ("web_search", "web search"), ("tool_call_id", "tool call ID"),
                          ("checkpointer", "check pointer"), ("createAgent", "create agent"),
                          ("LangGraph", "Lang Graph"), ("LangChain", "Lang Chain"),
                          ("ReAct", "Re act")]:
        text = text.replace(before, after)
    return text


def normalize(text):
    return "".join(c.lower() for c in text if c.isalnum())


def align(text, events):
    positions = [i for i, c in enumerate(text) if c.isalnum()]
    normalized = normalize(text)
    cursor = 0
    words = []
    for event in events:
        token = normalize(html.unescape(event["text"]))
        if not token:
            continue
        index = normalized.find(token, cursor)
        if index != cursor:
            raise ValueError(f"Unaligned boundary {event['text']!r} at {cursor}: {text}")
        end = index + len(token)
        words.append({"start": event["offset"] / 10_000_000,
                      "end": (event["offset"] + event["duration"]) / 10_000_000,
                      "from": positions[index], "to": positions[end-1]+1})
        cursor = end
    if cursor != len(normalized):
        raise ValueError(f"Incomplete boundaries ({cursor}/{len(normalized)}): {text}")
    return words


def caption_spans(beat, words, start, finish):
    rows = []
    cursor = 0
    for part in beat["captions"]:
        left, right = cursor, cursor + len(part)
        cursor = right
        selected = [w for w in words if w["from"] < right and w["to"] > left]
        if not selected:
            raise ValueError(f"Caption without spoken words: {part}")
        rows.append({"text": part, "start": max(start, start + selected[0]["start"] - .04),
                     "end": min(finish, start + selected[-1]["end"] + .08),
                     "words": [{**w, "start": start+w["start"], "end": start+w["end"],
                                "from": max(0,w["from"]-left), "to": min(len(part),w["to"]-left)} for w in selected]})
    for a, b in zip(rows, rows[1:]):
        a["end"] = min(a["end"], b["start"]-.005)
    if "".join(r["text"] for r in rows) != beat["say"]:
        raise ValueError("Caption segmentation changed narration")
    return rows


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    index_path = OUT / "voice-index.json"
    previous = json.loads(index_path.read_text()) if index_path.exists() else {}
    current = {}
    semaphore = asyncio.Semaphore(4)

    async def generate(scene, i, beat):
        name = f"{scene['id']}-{i:02d}"
        mp3, meta = OUT / f"{name}.mp3", OUT / f"{name}.jsonl"
        config = {"text": beat["say"], "voice": VOICE, "rate": RATE, "boundary": "WordBoundary"}
        async with semaphore:
            if not mp3.exists() or not meta.exists() or previous.get(name) != config:
                for attempt in range(3):
                    try:
                        await edge_tts.Communicate(spoken(beat["say"]), VOICE, rate=RATE,
                                                   boundary="WordBoundary").save(str(mp3), str(meta))
                        break
                    except Exception:
                        if attempt == 2:
                            raise
                        await asyncio.sleep(1)
            events = [json.loads(s) for s in meta.read_text().splitlines() if s]
            words = align(beat["say"], events)
            subprocess.run([FFMPEG, "-y", "-v", "error", "-i", str(mp3), "-ar", "24000", "-ac", "1",
                            str(OUT / f"{name}.wav")], check=True)
            current[name] = config
            # Persist successful segments so a network retry does not regenerate completed work.
            index_path.write_text(json.dumps({**previous, **current}, ensure_ascii=False, indent=2))
            print(f"voice {name} · {len(words)} boundaries", flush=True)
            return name, words

    generated = await asyncio.gather(*(generate(s, i, b) for s in STORY["scenes"] for i, b in enumerate(s["beats"])))
    words_by_name = dict(generated)
    clock, spans, captions = 0., [], []
    with wave.open(str(OUT / "narration.wav"), "wb") as total:
        total.setnchannels(1); total.setsampwidth(2); total.setframerate(24000)
        for scene in STORY["scenes"]:
            row = {"id": scene["id"], "start": clock, "beats": []}
            for i, beat in enumerate(scene["beats"]):
                total.writeframes(bytes(round(.12 * 24000) * 2)); clock += .12
                start = clock
                name = f"{scene['id']}-{i:02d}"
                with wave.open(str(OUT / f"{name}.wav"), "rb") as wav:
                    total.writeframes(wav.readframes(wav.getnframes()))
                    clock += wav.getnframes() / wav.getframerate()
                aligned = caption_spans(beat, words_by_name[name], start, clock)
                row["beats"].append({"start": start, "end": clock, "captions": aligned})
                captions += aligned
            gap = 1.8 if scene["id"] == "ending" else .25
            total.writeframes(bytes(round(gap * 24000) * 2)); clock += gap
            row["end"] = clock; spans.append(row)
    subprocess.run([FFMPEG, "-y", "-v", "error", "-i", str(OUT / "narration.wav"), "-af",
                    "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "libmp3lame",
                    "-b:a", "128k", str(OUT / "narration.mp3")], check=True)
    index_path.write_text(json.dumps(current, ensure_ascii=False, indent=2))
    (OUT / "timing.json").write_text(json.dumps({"duration": clock, "voice": VOICE, "rate": RATE,
                    "boundary": "WordBoundary", "scenes": spans}, ensure_ascii=False, indent=2))

    def stamp(t):
        n=round(t*1000)
        return f"{n//3600000:02d}:{n//60000%60:02d}:{n//1000%60:02d},{n%1000:03d}"
    (OUT / "subtitles.srt").write_text("\n\n".join(f"{i+1}\n{stamp(c['start'])} --> {stamp(c['end'])}\n{c['text']}" for i,c in enumerate(captions))+"\n")
    print(f"Narration ready: {clock:.2f} seconds · {len(captions)} aligned captions", flush=True)


asyncio.run(main())
