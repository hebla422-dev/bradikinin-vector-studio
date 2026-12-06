#!/usr/bin/env python3
"""
Bradikinin Vector Studio v7 — Spatial Two-Pass Linear -14 LUFS Audio Mastering (low-RAM chunked synthesis):
1. Evolving D-minor sub-drone (D2 -> A2/F3 -> dissonant Eb3 tension before peak dead-air) + low-passed room air
2. Dry/close Voice Bus with mandatory 1.5x vocal boost + de-ess 6.8kHz + alimiter=0.95
3. Quiet Bed Bus (2-4kHz carved -4dB, ducked -25dB under VO, -20dB on reveal holds)
4. Spatial House SFX Bus (-15ms pre-roll lead, screen-matched stereo pan ±45%, shared short dark-hallway reverb)
5. Two-Pass linear loudnorm (-14 LUFS, -1.5 dBTP) -> alimiter=0.88 -> final exact dead-air mute gate
"""
import argparse, json, math, os, re, subprocess, sys, wave
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR = 48000


def synthesize_evolving_dminor_bed(script, bed_wav, speech_windows, dead_air_windows):
    total_sec = float(script["total_duration_sec"])
    n = int(math.ceil(total_sec * SR))
    ctrl_sr = 100
    nc = int(math.ceil(total_sec * ctrl_sr)) + 2
    tc = np.arange(nc, dtype=np.float64) / ctrl_sr

    ten_c = np.full(nc, 0.35, dtype=np.float64)
    in_rev = np.zeros(nc, dtype=np.float64)
    in_rel = np.zeros(nc, dtype=np.float64)
    scenes = script["scenes"]
    rev_ids = {s["id"] for s in scenes[-3:]}
    for sc in scenes:
        c0 = max(0, int(sc["start_sec"] * ctrl_sr))
        c1 = min(nc, int((sc["start_sec"] + sc["duration_sec"]) * ctrl_sr))
        ten_c[c0:c1] = float(sc.get("tension", 0.5))
        if sc["id"] in rev_ids:
            in_rev[c0:c1] = 1.0
        if sc.get("tension", 0.5) <= 0.25:
            in_rel[c0:c1] = 1.0

    k_win = 150
    ten_c = np.convolve(ten_c, np.ones(k_win) / k_win, mode="same")

    eb_c = np.zeros(nc, dtype=np.float64)
    for da_s, _ in dead_air_windows:
        pre_s = max(0.0, da_s - 8.0)
        mask = (tc >= pre_s) & (tc <= da_s)
        if np.any(mask):
            eb_c[mask] = np.maximum(eb_c[mask], (tc[mask] - pre_s) / max(0.1, da_s - pre_s))

    env_c = np.full(nc, 0.28, dtype=np.float64)
    for ci in range(nc):
        sec = ci / ctrl_sr
        if sec < 1.0:
            env_c[ci] *= max(0.15, sec / 1.0)
        if in_rel[ci] > 0.5:
            env_c[ci] = 0.14
        elif in_rev[ci] > 0.5:
            env_c[ci] = 0.20
        for sw_s, sw_e in speech_windows:
            if sw_s - 0.14 <= sec <= sw_e + 0.16:
                env_c[ci] = min(env_c[ci], 0.065)
                break
        for da_s, da_e in dead_air_windows:
            if da_s <= sec <= da_e:
                env_c[ci] = 0.0
                break

    sm_env = np.zeros(nc, dtype=np.float64)
    cur = 0.0
    for ci in range(nc):
        tgt = env_c[ci]
        a = 0.65 if tgt == 0.0 else (0.20 if tgt < cur else 0.08)
        cur += (tgt - cur) * a
        if tgt == 0.0 and cur < 1e-4:
            cur = 0.0
        sm_env[ci] = cur

    rng = np.random.default_rng(422077)
    two_pi = 2.0 * np.pi
    os.makedirs(os.path.dirname(bed_wav), exist_ok=True)

    # Low-RAM 1-second chunked synthesis with clean FFT-filtered room air per chunk (overlap-add smooth)
    chunk = SR  # 1.0s
    freqs = np.fft.rfftfreq(chunk, d=1.0 / SR)
    lp_shape = np.where((freqs >= 34.0) & (freqs <= 260.0), 1.0 / np.sqrt(np.maximum(freqs, 34.0)), 0.0)
    lp_shape *= np.exp(-((freqs / 195.0) ** 2))
    # Smooth chunk fade to avoid block edge clicks
    fade_n = 512

    with wave.open(bed_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)

        prev_rl = 0.0
        prev_rr = 0.0
        for start in range(0, n, chunk):
            end = min(n, start + chunk)
            m = end - start
            t = np.arange(start, end, dtype=np.float64) / SR
            ten_s = np.interp(t, tc, ten_c)
            eb_s = np.interp(t, tc, eb_c)
            env_s = np.interp(t, tc, sm_env)

            lfo = 0.76 + 0.24 * np.sin(two_pi * 0.11 * t)
            w_a2 = 0.12 + 0.26 * ten_s
            w_f3 = 0.05 + 0.20 * np.clip((ten_s - 0.35) / 0.65, 0.0, 1.0)
            w_eb3 = 0.032 * eb_s

            dl = (
                0.52 * np.sin(two_pi * 73.42 * t)
                + w_a2 * np.sin(two_pi * 110.00 * t + 0.25)
                + w_f3 * np.sin(two_pi * 174.61 * t + 0.70)
                + w_eb3 * np.sin(two_pi * 155.56 * t + 1.1)
            ) * lfo
            dr = (
                0.52 * np.sin(two_pi * 73.55 * t + 0.4)
                + w_a2 * np.sin(two_pi * 109.89 * t + 1.1)
                + w_f3 * np.sin(two_pi * 174.70 * t + 2.0)
                + w_eb3 * np.sin(two_pi * 155.44 * t + 2.3)
            ) * lfo

            # Spectral low-passed room air (fixed chunk length then sliced to m)
            rl = np.fft.irfft(np.fft.rfft(rng.standard_normal(chunk)) * lp_shape, n=chunk)[:m]
            rr = np.fft.irfft(np.fft.rfft(rng.standard_normal(chunk)) * lp_shape, n=chunk)[:m]
            rl /= max(1e-6, np.std(rl) * 3.5)
            rr /= max(1e-6, np.std(rr) * 3.5)
            if m > fade_n:
                ramp = np.linspace(0.0, 1.0, fade_n)
                rl[:fade_n] = prev_rl * (1.0 - ramp) + rl[:fade_n] * ramp
                rr[:fade_n] = prev_rr * (1.0 - ramp) + rr[:fade_n] * ramp
            prev_rl = float(rl[-1])
            prev_rr = float(rr[-1])

            left = (dl * 0.24 + rl * 0.11) * env_s
            right = (dr * 0.24 + rr * 0.11) * env_s

            for da_s, da_e in dead_air_windows:
                if da_e < start / SR or da_s > end / SR:
                    continue
                mask = (t >= da_s) & (t <= da_e)
                left[mask] = 0.0
                right[mask] = 0.0

            pcm = np.empty(m * 2, dtype=np.int16)
            pcm[0::2] = np.clip(left * 32767.0, -32767, 32767).astype(np.int16)
            pcm[1::2] = np.clip(right * 32767.0, -32767, 32767).astype(np.int16)
            wf.writeframes(pcm.tobytes())

    print(f"Synthesized evolving D-minor bed -> {bed_wav} ({os.path.getsize(bed_wav)}B)", flush=True)


def build_mute_expr(dead_air_windows):
    if not dead_air_windows:
        return "1"
    return "if(" + "+".join(f"between(t,{s:.4f},{e:.4f})" for s, e in dead_air_windows) + ",0,1)"


def build_bed_duck_expr(speech_windows, dead_air_windows, reveal_start_sec):
    mute = "+".join(f"between(t,{s:.4f},{e:.4f})" for s, e in dead_air_windows)
    sp = "+".join(f"between(t,{max(0.0, s - 0.12):.4f},{e + 0.14:.4f})" for s, e in speech_windows)
    return f"if({mute},0,if({sp},0.052,if(gte(t,{reveal_start_sec:.3f}),0.100,0.125)))"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", default="fridge-stops-humming")
    args = ap.parse_args()

    ep_dir = os.path.join(ROOT, "episodes", args.episode)
    script = json.load(open(os.path.join(ep_dir, "script.json")))
    bed_wav = os.path.join(ep_dir, "audio", "bed_dminor.wav")
    premaster_wav = os.path.join(ep_dir, "audio", "premaster_mix.wav")
    master_wav = os.path.join(ep_dir, "audio", "master_mix.wav")
    total_sec = float(script["total_duration_sec"])

    speech_windows, voice_clips, sfx_clips = [], [], []
    for sc in script["scenes"]:
        for cl in sc["audio_clips"]:
            s0 = float(cl["global_start_sec"])
            dur = float(cl["duration_sec"])
            speech_windows.append((s0, s0 + dur))
            voice_clips.append((os.path.join(ROOT, cl["file"]), s0))
        for sf in sc.get("sfx", []):
            sfx_clips.append(sf)

    dead_air_windows = [(float(w["start_sec"]), float(w["end_sec"])) for w in script["dead_air_windows"]]
    reveal_start_sec = float(script["scenes"][-3]["start_sec"])

    synthesize_evolving_dminor_bed(script, bed_wav, speech_windows, dead_air_windows)

    bgm_dark = os.path.join(ROOT, script["bgm"]["dark_ambient_bgm"])
    bgm_room = os.path.join(ROOT, script["bgm"]["night_room_air"])

    inputs = [
        "-i", bed_wav,
        "-stream_loop", "-1", "-i", bgm_dark,
        "-stream_loop", "-1", "-i", bgm_room,
    ]
    v_start = 3
    for p, _ in voice_clips:
        inputs += ["-i", p]
    s_start = v_start + len(voice_clips)
    for sf in sfx_clips:
        inputs += ["-i", os.path.join(ROOT, sf["file"])]

    mute_expr = build_mute_expr(dead_air_windows)
    duck_expr = build_bed_duck_expr(speech_windows, dead_air_windows, reveal_start_sec)

    filters = []
    filters.append(
        f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,highpass=f=30,"
        f"atrim=0:{total_sec:.4f},asetpts=PTS-STARTPTS,"
        f"equalizer=f=3000:t=q:w=1.2:g=-4,volume='{mute_expr}':eval=frame[bed_drone]"
    )
    filters.append(
        f"[1:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{total_sec:.4f},asetpts=PTS-STARTPTS,"
        f"highpass=f=35,lowpass=f=750,equalizer=f=3000:t=q:w=1.2:g=-4,"
        f"volume='{duck_expr}':eval=frame,volume=0.72[bed_dark]"
    )
    filters.append(
        f"[2:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{total_sec:.4f},asetpts=PTS-STARTPTS,"
        f"highpass=f=40,lowpass=f=850,equalizer=f=3000:t=q:w=1.2:g=-4,"
        f"volume='{duck_expr}':eval=frame,volume=0.55[bed_room]"
    )
    filters.append(
        "[bed_drone][bed_dark][bed_room]amix=inputs=3:duration=first:normalize=0,"
        f"volume='{mute_expr}':eval=frame[bed_bus]"
    )

    v_labels = []
    for i, (_, gs) in enumerate(voice_clips):
        d_ms = int(round(gs * 1000))
        lbl = f"v{i}"
        filters.append(
            f"[{v_start + i}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
            f"adelay={d_ms}|{d_ms},apad=whole_dur={total_sec:.4f},atrim=0:{total_sec:.4f}[{lbl}]"
        )
        v_labels.append(f"[{lbl}]")

    filters.append(
        f"{''.join(v_labels)}amix=inputs={len(v_labels)}:duration=first:normalize=0,"
        "highpass=f=85,"
        "equalizer=f=500:t=q:w=1.5:g=-1.5,"
        "equalizer=f=3000:t=q:w=1.2:g=2.0,"
        "equalizer=f=6800:t=q:w=2.0:g=-2.5,"
        "acompressor=threshold=-22dB:ratio=3:attack=3:release=18:makeup=3dB,"
        "volume=1.5,alimiter=limit=0.95:level=0,"
        f"volume='{mute_expr}':eval=frame[voice_bus]"
    )

    s_labels = []
    for i, sf in enumerate(sfx_clips):
        gs = float(sf["global_start_sec"])
        d_ms = max(0, int(round((gs - 0.015) * 1000)))
        dur = float(sf["duration_sec"])
        fi = min(0.06, dur * 0.15)
        fo = min(0.28, dur * 0.35)
        fo_st = max(0.0, dur - fo)
        gain_db = float(sf.get("gain_db", -16.0))
        pan_val = max(-0.45, min(0.45, float(sf.get("pan", 0.0))))
        l_gain = math.sqrt(0.5 * (1.0 - pan_val))
        r_gain = math.sqrt(0.5 * (1.0 + pan_val))
        lbl = f"s{i}"
        filters.append(
            f"[{s_start + i}:a]aformat=sample_rates=48000:channel_layouts=mono,"
            f"atrim=0:{dur:.3f},asetpts=PTS-STARTPTS,"
            f"afade=t=in:st=0:d={fi:.3f},afade=t=out:st={fo_st:.3f}:d={fo:.3f},"
            f"highpass=f=45,lowpass=f=6000,"
            f"pan=stereo|c0={l_gain:.4f}*c0|c1={r_gain:.4f}*c0,"
            f"volume={gain_db:.1f}dB,adelay={d_ms}|{d_ms},"
            f"apad=whole_dur={total_sec:.4f},atrim=0:{total_sec:.4f}[{lbl}]"
        )
        s_labels.append(f"[{lbl}]")

    filters.append(
        f"{''.join(s_labels)}amix=inputs={len(s_labels)}:duration=first:normalize=0,"
        "aecho=0.85:0.70:26|52:0.16|0.09,lowpass=f=5200,"
        f"volume='{mute_expr}':eval=frame[sfx_bus]"
    )

    filters.append(
        "[voice_bus][bed_bus][sfx_bus]amix=inputs=3:duration=first:normalize=0,"
        f"volume='{mute_expr}':eval=frame,atrim=0:{total_sec:.4f},asetpts=PTS-STARTPTS[premaster]"
    )

    fg_path = os.path.join(ep_dir, "audio", "mix_filtergraph.txt")
    open(fg_path, "w").write(";\n".join(filters))

    print("Building spatial premaster mix...", flush=True)
    subprocess.run([
        "ffmpeg", "-y", *inputs, "-filter_complex_script", fg_path,
        "-map", "[premaster]", "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", premaster_wav
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)

    print("Pass 1: Measuring integrated loudness (loudnorm)...", flush=True)
    p1 = subprocess.run([
        "ffmpeg", "-i", premaster_wav,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
        "-f", "null", "-"
    ], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, check=True)
    m = re.search(r'\{\s*"input_i"[\s\S]*?\}', p1.stderr)
    if not m:
        raise RuntimeError(f"Failed to parse loudnorm pass 1 JSON:\n{p1.stderr[-800:]}")
    stats = json.loads(m.group(0))
    print(f"  Pass 1: I={stats['input_i']} LUFS, TP={stats['input_tp']} dBTP, LRA={stats['input_lra']}", flush=True)

    print("Pass 2: Applying linear loudnorm -> alimiter=0.88 -> exact dead-air mute gate...", flush=True)
    ln2 = (
        f"loudnorm=I=-14:TP=-1.5:LRA=11:"
        f"measured_I={stats['input_i']}:measured_LRA={stats['input_lra']}:"
        f"measured_TP={stats['input_tp']}:measured_thresh={stats['input_thresh']}:"
        f"offset={stats['target_offset']}:linear=true,"
        f"alimiter=limit=0.88:level=0,"
        f"volume='{mute_expr}':eval=frame,"
        f"atrim=0:{total_sec:.4f},asetpts=PTS-STARTPTS"
    )
    subprocess.run([
        "ffmpeg", "-y", "-i", premaster_wav,
        "-af", ln2, "-c:a", "pcm_s16le", "-ar", "48000", "-ac", "2", master_wav
    ], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    if os.path.exists(premaster_wav):
        os.remove(premaster_wav)

    p_chk = subprocess.run([
        "ffmpeg", "-i", master_wav, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"
    ], stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, check=True)
    m2 = re.search(r'\{\s*"input_i"[\s\S]*?\}', p_chk.stderr)
    final_stats = json.loads(m2.group(0)) if m2 else {}
    print(f"FINAL MASTER: {master_wav} ({os.path.getsize(master_wav)}B)")
    print(f"  Verified Loudness: I={final_stats.get('input_i')} LUFS, TP={final_stats.get('input_tp')} dBTP")


if __name__ == "__main__":
    main()
