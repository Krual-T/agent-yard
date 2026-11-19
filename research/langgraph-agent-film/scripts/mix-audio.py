# /// script
# requires-python = ">=3.11"
# dependencies = ["imageio-ffmpeg==0.8.0"]
# ///
"""Original quiet transition tones; clean narration remains separately available."""
import array, json, math, subprocess, wave
from pathlib import Path
import imageio_ffmpeg
out=Path(__file__).resolve().parents[1]/'public'/'media'
timing=json.loads((out/'timing.json').read_text())
story=json.loads((out/'story.json').read_text())
rate=24000
samples=array.array('h',[0])*math.ceil((timing['duration']+.05)*rate)
chapters=set()
for shot,scene in zip(timing['scenes'],story['scenes']):
    if scene['stage'] in chapters: continue
    chapters.add(scene['stage'])
    begin=round(shot['start']*rate)
    for i in range(round(rate*1.7)):
        if begin+i>=len(samples): break
        t=i/rate
        envelope=min(1,t/.07)*math.exp(-t*3.1)*(1-min(1,max(0,t-1.4)/.3))
        tone=(math.sin(2*math.pi*440*t)+.42*math.sin(2*math.pi*660*t)+.22*math.sin(2*math.pi*884*t))/1.64
        samples[begin+i]=round(900*envelope*tone)
with wave.open(str(out/'transition-tones.wav'),'wb') as wav:
    wav.setnchannels(1);wav.setsampwidth(2);wav.setframerate(rate);wav.writeframes(samples.tobytes())
ffmpeg=imageio_ffmpeg.get_ffmpeg_exe()
subprocess.run([ffmpeg,'-y','-v','error','-i',str(out/'narration.mp3'),'-i',str(out/'transition-tones.wav'),'-filter_complex','[0:a][1:a]amix=inputs=2:duration=first:normalize=0,alimiter=limit=0.891:level=false','-ar','48000','-c:a','libmp3lame','-b:a','160k',str(out/'soundtrack.mp3')],check=True)
print(f'Mixed {len(chapters)} quiet chapter transitions; duration {timing["duration"]:.2f}s.')
