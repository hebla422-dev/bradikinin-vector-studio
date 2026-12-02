#!/usr/bin/env python3
"""Generate a 15.0s stereo 48kHz atmospheric D-minor sub-drone + soft rain air bed
for v6_visual_preview.mp4, with exact dead-air silence during Shot 3's electrical dip (12.4s..13.9s)."""
import math, os, struct, wave

SR = 48000
DUR = 15.0
N = int(SR * DUR)
OUT = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "episodes", "preview-v6", "preview_bed.wav")
os.makedirs(os.path.dirname(OUT), exist_ok=True)

def mulberry32(seed):
    a = seed & 0xFFFFFFFF
    while True:
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((a ^ (a >> 15)) * (1 | a)) & 0xFFFFFFFF
        t = (t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) ^ t
        yield ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296.0

rng = mulberry32(99104)
b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0
lp_l = lp_r = 0.0
two_pi = 2.0 * math.pi

with wave.open(OUT, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    buf = bytearray(N * 4)
    for i in range(N):
        t = i / SR
        # Exact dead-air mute during Shot 3 electrical dip (12.40s .. 13.90s)!
        if 12.40 <= t <= 13.90:
            continue
        fade = min(1.0, t / 0.6, (DUR - t) / 0.8)
        lfo = 0.72 + 0.28 * math.sin(two_pi * 0.14 * t)
        d_l = (0.50 * math.sin(two_pi * 73.42 * t) + 0.28 * math.sin(two_pi * 110.0 * t + 0.3) + 0.16 * math.sin(two_pi * 174.61 * t)) * lfo
        d_r = (0.50 * math.sin(two_pi * 73.56 * t + 0.4) + 0.28 * math.sin(two_pi * 109.88 * t + 1.1) + 0.16 * math.sin(two_pi * 174.70 * t + 2.0)) * lfo
        w = next(rng) * 2.0 - 1.0
        b0 = 0.99886 * b0 + w * 0.0555179
        b1 = 0.99332 * b1 + w * 0.0750759
        b2 = 0.96900 * b2 + w * 0.1538520
        b3 = 0.86650 * b3 + w * 0.3104856
        b4 = 0.55000 * b4 + w * 0.5329522
        b5 = -0.7616 * b5 - w * 0.0168980
        pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.05
        b6 = w * 0.115926
        # Slightly airier rain hush during Shot 1 (0..5s)
        alpha = 0.09 if t < 5.0 else 0.045
        lp_l += alpha * (pink - lp_l)
        lp_r += alpha * ((pink * 0.85 + (next(rng) * 2.0 - 1.0) * 0.02) - lp_r)
        sl = (d_l * 0.22 + lp_l * 0.34) * fade
        sr_v = (d_r * 0.22 + lp_r * 0.34) * fade
        struct.pack_into("<hh", buf, i * 4, max(-32767, min(32767, int(sl * 32767))), max(-32767, min(32767, int(sr_v * 32767))))
    wf.writeframes(buf)
print("Wrote", OUT, os.path.getsize(OUT))
