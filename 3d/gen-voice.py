#!/usr/bin/env python3
"""为故事每一拍生成中文配音（神经网络语音 Kokoro v1.1，女声 + 男声两套）。

用法：
  KOKORO_DIR=/tmp/tts/kokoro python3 gen-voice.py

依赖：
  pip install --user sherpa-onnx numpy
  模型：csukuangfj/kokoro-multi-lang-v1_1（hf-mirror.com 可下载），目录里需要
  model.onnx voices.bin tokens.txt lexicon-us-en.txt lexicon-zh.txt
  espeak-ng-data/ dict/ date-zh.fst number-zh.fst phone-zh.fst
输出：voice/f/NN.m4a、voice/m/NN.m4a 与 voice/manifest.json
（build.mjs 会把两套音频内联进单文件 HTML）
"""
import json
import os
import re
import subprocess
import wave
from pathlib import Path

import numpy as np
import sherpa_onnx

HERE = Path(__file__).resolve().parent
SRC = (HERE / 'src' / '06-game.js').read_text(encoding='utf-8')
BLOCK = SRC[SRC.index('const STORY = ['):SRC.index('const STORY_LEN')]
TEXTS = re.findall(r"text: '([^']+)'", BLOCK)
if not TEXTS:
    raise SystemExit('没有解析到字幕')

K = Path(os.environ.get('KOKORO_DIR', '/tmp/tts/kokoro'))
SPEED = float(os.environ.get('SPEED', '1.08'))
TARGET_RMS = 0.085   # 每段统一响度
PEAK = 0.94
SETS = {'f': {'sid': 10, 'label': '女声'}, 'm': {'sid': 100, 'label': '男声'}}
CN = '零一二三四五六七八九'


def num_cn(n: int) -> str:
    if n < 10:
        return CN[n]
    if n < 20:
        return '十' + (CN[n % 10] if n % 10 else '')
    if n < 100:
        return CN[n // 10] + '十' + (CN[n % 10] if n % 10 else '')
    return ''.join(CN[int(d)] for d in str(n))


def speakable(t: str) -> str:
    """字幕 → 适合朗读的文本"""
    t = re.sub(r'No\.(\d+)', lambda m: num_cn(int(m.group(1))) + '号', t)
    t = t.replace('——', '，').replace('：', '，').replace('、', '，')
    t = t.replace('MiniMax M4', 'Mini Max M4')
    return t


cfg = sherpa_onnx.OfflineTtsConfig(
    model=sherpa_onnx.OfflineTtsModelConfig(
        kokoro=sherpa_onnx.OfflineTtsKokoroModelConfig(
            model=str(K / 'model.onnx'), voices=str(K / 'voices.bin'), tokens=str(K / 'tokens.txt'),
            data_dir=str(K / 'espeak-ng-data'), dict_dir=str(K / 'dict'),
            lexicon=f'{K / "lexicon-us-en.txt"},{K / "lexicon-zh.txt"}'),
        num_threads=4, provider='cpu'),
    rule_fsts=','.join(str(K / f) for f in ('date-zh.fst', 'number-zh.fst', 'phone-zh.fst')),
    max_num_sentences=1)
if not cfg.validate():
    raise SystemExit('TTS 配置无效')
tts = sherpa_onnx.OfflineTts(cfg)
SR = tts.sample_rate

manifest = {'engine': 'sherpa-onnx kokoro-multi-lang-v1_1', 'speed': SPEED, 'sets': {}}
for key, meta in SETS.items():
    out_dir = HERE / 'voice' / key
    out_dir.mkdir(parents=True, exist_ok=True)
    clips = []
    for i, text in enumerate(TEXTS):
        name = f'{i + 1:02d}'
        say = speakable(text)
        audio = tts.generate(say, sid=meta['sid'], speed=SPEED)
        s = np.asarray(audio.samples, dtype=np.float32)
        # 只裁掉多余静音，保留完整的起音和尾音
        idx = np.where(np.abs(s) > 0.0015)[0]
        if len(idx):
            s = s[max(0, idx[0] - int(0.09 * SR)):min(len(s), idx[-1] + int(0.22 * SR))]
        rms = float(np.sqrt((s ** 2).mean())) or 1e-6
        s = s * (TARGET_RMS / rms)
        peak = float(np.abs(s).max())
        if peak > PEAK:
            s = np.tanh(s / peak * 1.6) / np.tanh(1.6) * PEAK
        wav = out_dir / f'{name}.wav'
        m4a = out_dir / f'{name}.m4a'
        with wave.open(str(wav), 'wb') as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((np.clip(s, -1, 1) * 32767).astype(np.int16).tobytes())
        subprocess.run(['afconvert', '-f', 'm4af', '-d', 'aac', '-b', '48000', '-c', '1', str(wav), str(m4a)], check=True)
        wav.unlink()
        clips.append({'i': i, 'text': text, 'say': say, 'dur': round(len(s) / SR, 2),
                      'file': f'{key}/{m4a.name}', 'mime': 'audio/mp4', 'bytes': m4a.stat().st_size})
        print(key, name, f'{clips[-1]["dur"]:5.2f}s', f'{m4a.stat().st_size / 1024:6.1f}KB', text)
    manifest['sets'][key] = {'sid': meta['sid'], 'label': meta['label'], 'clips': clips}
    print(key, 'total %.1fs %.0fKB' % (sum(c['dur'] for c in clips), sum(c['bytes'] for c in clips) / 1024))

(HERE / 'voice' / 'manifest.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding='utf-8')
