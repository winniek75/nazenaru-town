# 指令の音声を作る。 python3 tools/make_audio.py  （pyopenjtalk と ffmpeg が必要）
import json, subprocess, sys, tempfile, os
import numpy as np, pyopenjtalk
from scipy.io import wavfile
root = os.path.join(os.path.dirname(__file__), '..')
quests = json.load(open(os.path.join(root, 'content/theme1/quests.json'), encoding='utf-8'))
out = os.path.join(root, 'public/audio/theme1'); os.makedirs(out, exist_ok=True)
for q in quests:
    text = q['listen']['script']
    for a, b in [('「', ''), ('」', ''), ('『', ''), ('』', ''), ('!', '。'), ('?', '。'), ('・', '、')]: text = text.replace(a, b)
    parts = [p for p in text.split('。') if p.strip()]
    chunks = []
    for p in parts:
        wav, sr = pyopenjtalk.tts(p + '。', speed=0.95)
        chunks += [wav, np.zeros(int(sr * 0.28))]
    wav = np.concatenate(chunks)
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f: tmp = f.name
    wavfile.write(tmp, sr, wav.astype(np.int16))
    dst = os.path.join(out, f"q{q['no']:02d}.mp3")
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', tmp, '-ac', '1', '-b:a', '48k', dst], check=True); os.unlink(tmp)
    print(f"q{q['no']:02d} {len(wav)/sr:.1f}秒 {os.path.getsize(dst)//1024}KB")
