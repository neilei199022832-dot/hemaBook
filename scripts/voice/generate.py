"""
Запись голосов учебника моделью Silero v5_cis_base (MIT). Как запускать — в README, раздел «Озвучка».

  python generate.py <phrases.json> <v5_cis_base.pt> <папка проекта> [кто...]

Для каждого персонажа пишет public/voice/<кто>-<хеш>.mp3 (все фразы подряд) и scripts/voice/index/<кто>.json;
затем merge_index.mjs собирает из них src/data/voiceIndex.json.
"""
import hashlib, json, re, sys, warnings
from pathlib import Path

warnings.filterwarnings('ignore')
import lameenc
import numpy as np
import torch
from silero_stress import load_accentor

VOICES = {
    'martin': 'ru_safarhuja', 'oswald': 'ru_roman', 'ulrich': 'ru_miyau', 'agatha': 'ru_zhadyra',
    'jost': 'ru_bogdan', 'bertold': 'ru_kejilgan', 'kaspar': 'ru_alexandr', 'meister': 'ru_eduard',
    'trainer': 'ru_eduard',
}
# Где автоматическая разметка ошибается: «вс+ё» вместо «вс+е», «не б+ыло» вместо «н+е было»
FIXES = [('Н+у, почт+и вс+ё.', 'Н+у, почт+и вс+е.'), ('Вс+ё в+ерят', 'Вс+е в+ерят'), ('н+е б+ыло', 'н+е было')]
SR, GAP, KBPS = 24000, 0.15, 48

sys.stdout.reconfigure(encoding='utf-8')
torch.set_num_threads(3)
phrases = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))
model = torch.package.PackageImporter(sys.argv[2]).load_pickle('tts_models', 'model')
root = Path(sys.argv[3])
accentor = load_accentor()


def stressed(text):
    """{…} уже размечено вручную (термины), остальное размечает silero-stress"""
    parts = re.split(r'(\{[^}]+\})', text)
    out = ''.join(p[1:-1] if p.startswith('{') else accentor(p) if re.search('[а-яё]', p, re.I) else p for p in parts)
    for a, b in FIXES:
        out = out.replace(a, b)
    return out


def trim(x):
    """Обрезает тишину по краям, оставляя 30 мс"""
    loud = np.flatnonzero(np.abs(x) > 0.01)
    if not len(loud):
        raise ValueError('пустая запись')
    pad = int(SR * 0.03)
    return x[max(0, loud[0] - pad): loud[-1] + pad]


def level(x):
    """Одинаковая громкость у всех голосов, без перегруза"""
    voiced = x[np.abs(x) > 0.02]
    return x * min(0.12 / np.sqrt((voiced ** 2).mean()), 0.95 / np.abs(x).max())


for who in sys.argv[4:] or VOICES:
    clips, audio, pos = {}, [], 0
    for key, text in phrases[who].items():
        s = stressed(text)
        x = level(trim(model.apply_tts(text=s, speaker=VOICES[who], sample_rate=SR).numpy()))
        clips[key] = [round(pos / SR, 3), round(len(x) / SR, 3)]
        gap = np.zeros(int(SR * GAP), dtype=np.float32)
        audio += [x, gap]
        pos += len(x) + len(gap)
    pcm = (np.concatenate(audio) * 32767).astype(np.int16).tobytes()
    e = lameenc.Encoder()
    e.set_bit_rate(KBPS); e.set_in_sample_rate(SR); e.set_channels(1); e.set_quality(2); e.silence()
    mp3 = e.encode(pcm) + e.flush()
    name = f'{who}-{hashlib.sha256(mp3).hexdigest()[:8]}.mp3'
    out = root / 'public/voice'
    out.mkdir(parents=True, exist_ok=True)
    for old in out.glob(f'{who}-*.mp3'):
        old.unlink()
    (out / name).write_bytes(mp3)
    idx = root / 'scripts/voice/index'
    idx.mkdir(parents=True, exist_ok=True)
    (idx / f'{who}.json').write_text(json.dumps({'file': name, 'clips': clips}, ensure_ascii=False), encoding='utf-8')
    rate = sorted((d / max(len(k), 1), k, d) for k, (_, d) in clips.items() if len(k) > 5)
    print(who, len(clips), f'{pos / SR:.0f} с', f'{len(mp3) / 1e6:.2f} МБ', 'быстрее всех', rate[0], 'медленнее', rate[-1], flush=True)
