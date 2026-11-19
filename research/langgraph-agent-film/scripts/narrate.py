# /// script
# requires-python = ">=3.11"
# dependencies = ["edge-tts==7.3.1", "imageio-ffmpeg==0.8.0"]
# ///
"""Synthesize public teaching text; derive the film clock from actual audio."""
import asyncio
import json
from pathlib import Path
import subprocess
import wave
import edge_tts
import imageio_ffmpeg

OUT = Path(__file__).resolve().parents[1] / "public" / "media"
STORY = json.loads((OUT / "story.json").read_text())
VOICE = "zh-CN-YunxiNeural"
RATE = "+5%"
FFMPEG = imageio_ffmpeg.get_ffmpeg_exe()


def spoken(text):
    for before, after in [("beforeModel", "before model"), ("afterModel", "after model"),
                          ("wrapToolCall", "wrap tool call"), ("read_file", "read file"),
                          ("web_search", "web search"), ("tool_call_id", "tool call ID"),
                          ("tool call", "tool call"), ("checkpointer", "check pointer"),
                          ("createAgent", "create agent"), ("LangGraph", "Lang Graph"),
                          ("LangChain", "Lang Chain"), ("ReAct", "Re act")]:
        text = text.replace(before, after)
    return text


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    previous_path = OUT / "voice-index.json"
    previous = json.loads(previous_path.read_text()) if previous_path.exists() else {}
    current = {}
    semaphore = asyncio.Semaphore(4)

    async def generate(scene, i, beat):
        name = f"{scene['id']}-{i:02d}"
        mp3 = OUT / f"{name}.mp3"
        config = {"text": beat["say"], "voice": VOICE, "rate": RATE}
        async with semaphore:
            if not mp3.exists() or previous.get(name) != config:
                for attempt in range(3):
                    try:
                        await edge_tts.Communicate(spoken(beat["say"]), VOICE, rate=RATE).save(str(mp3))
                        break
                    except Exception:
                        if attempt == 2:
                            raise
                        await asyncio.sleep(1)
            subprocess.run([FFMPEG, "-y", "-v", "error", "-i", str(mp3), "-ar", "24000", "-ac", "1", str(OUT / f"{name}.wav")], check=True)
            current[name] = config
            print(f"voice {name}", flush=True)

    await asyncio.gather(*(generate(s, i, b) for s in STORY["scenes"] for i, b in enumerate(s["beats"])))
    previous_path.write_text(json.dumps(current, ensure_ascii=False, indent=2))
    clock = 0.0
    spans = []
    captions = []
    with wave.open(str(OUT / "narration.wav"), "wb") as total:
        total.setnchannels(1)
        total.setsampwidth(2)
        total.setframerate(24000)
        for scene in STORY["scenes"]:
            row = {"id": scene["id"], "start": clock, "beats": []}
            for i, beat in enumerate(scene["beats"]):
                gap = 0.35
                total.writeframes(bytes(round(gap * 24000) * 2))
                clock += gap
                start = clock
                with wave.open(str(OUT / f"{scene['id']}-{i:02d}.wav"), "rb") as wav:
                    total.writeframes(wav.readframes(wav.getnframes()))
                    clock += wav.getnframes() / wav.getframerate()
                row["beats"].append({"start": start, "end": clock})
                # Short captions use the same phrase-length weighting as the HTML renderer.
                pieces = []
                import re
                for phrase in re.findall(r"[^，。！？；：]+[，。！？；：]?", beat["say"]):
                    for i in range(0, len(phrase), 22):
                        chunk = phrase[i:i+22]
                        if pieces and len(pieces[-1]) + len(chunk) <= 22:
                            pieces[-1] += chunk
                        else:
                            pieces.append(chunk)
                offset = start
                length = sum(len(p) for p in pieces)
                for p in pieces:
                    end = offset + (clock-start)*len(p)/max(1,length)
                    captions.append((offset,end,p))
                    offset=end
            gap = 3 if scene["id"] == "close" else 0.85
            total.writeframes(bytes(round(gap * 24000) * 2))
            clock += gap
            row["end"] = clock
            spans.append(row)
    subprocess.run([FFMPEG, "-y", "-v", "error", "-i", str(OUT / "narration.wav"), "-af", "loudnorm=I=-16:TP=-1.5:LRA=11", "-ar", "48000", "-c:a", "libmp3lame", "-b:a", "128k", str(OUT / "narration.mp3")], check=True)
    timing = {"duration": clock, "voice": VOICE, "rate": RATE, "scenes": spans}
    (OUT / "timing.json").write_text(json.dumps(timing, ensure_ascii=False, indent=2))

    def stamp(t):
        n=round(t*1000)
        return f"{n//3600000:02d}:{n//60000%60:02d}:{n//1000%60:02d},{n%1000:03d}"
    (OUT / "subtitles.srt").write_text("\n\n".join(f"{i+1}\n{stamp(s)} --> {stamp(e)}\n{t}" for i,(s,e,t) in enumerate(captions))+"\n")
    print(f"Narration ready: {clock:.2f} seconds", flush=True)


asyncio.run(main())
