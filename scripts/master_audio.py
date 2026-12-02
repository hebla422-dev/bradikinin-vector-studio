#!/usr/bin/env python3
"""
Synthesizes the D-minor sub-drone + heavily low-passed pink room air,
then mixes Fish Audio voiceover chunks + Freesound API v2 SFX & ambient beds
with -21 dB speech ducking, exact dead-air mutes, OpenMontage voice EQ/comp,
and -14 LUFS loudness mastering.
"""
import json
import math
import os
import struct
import subprocess
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP_DIR = os.path.join(ROOT, "episodes", "hallway-lag")
SCRIPT_PATH = os.path.join(EP_DIR, "script.json")
BED_WAV = os.path.join(EP_DIR, "audio", "bed_dminor.wav")
MASTER_WAV = os.path.join(EP_DIR, "audio", "master_mix.wav")

SR = 48000


def mulberry32(seed: int):
    a = seed & 0xFFFFFFFF
    while True:
        a = (a + 0x6D2B79F5) & 0xFFFFFFFF
        t = ((a ^ (a >> 15)) * (1 | a)) & 0xFFFFFFFF
        t = (t + (((t ^ (t >> 7)) * (61 | t)) & 0xFFFFFFFF)) ^ t
        yield ((t ^ (t >> 14)) & 0xFFFFFFFF) / 4294967296.0


def synthesize_dminor_bed(total_sec: float, speech_windows, dead_air_windows, morning_window):
    """
    Generate stereo 48 kHz WAV:
    - D2 (73.42 Hz) + A2 (110.00 Hz) + F3 (174.61 Hz) with 0.11 Hz LFO
    - Heavily low-passed pink noise for quiet room air (zero analog tape hiss)
    - Smooth -21 dB ducking under narration & hard volume=0 mute on dead_air_windows
    """
    n_samples = int(math.ceil(total_sec * SR))
    rng = mulberry32(422091)

    # Precompute fast 100 Hz control envelope (gain for bed at every 10 ms)
    ctrl_rate = 100
    n_ctrl = int(math.ceil(total_sec * ctrl_rate)) + 2
    target_gain = [1.0] * n_ctrl
    for ci in range(n_ctrl):
        t = ci / ctrl_rate
        # Morning calm dip during Scene 13 (before Scale Reveal returns dread)
        if morning_window[0] <= t <= morning_window[1]:
            target_gain[ci] = 0.28
        # Speech ducking: -20 to -22 dB (0.09 linear ~ -21 dB relative to un-ducked peak)
        for sw_s, sw_e in speech_windows:
            if sw_s - 0.15 <= t <= sw_e + 0.18:
                target_gain[ci] = min(target_gain[ci], 0.12)
                break
        # Hard dead-air mute (volume=0) on peak narrator slip dip & final reveal silence
        for da_s, da_e in dead_air_windows:
            if da_s <= t <= da_e:
                target_gain[ci] = 0.0
                break

    # Smooth transitions gently (~40ms) except hard snap into dead-air (~15ms)
    env = [0.0] * n_ctrl
    cur = 0.0
    for ci in range(n_ctrl):
        tgt = target_gain[ci]
        alpha = 0.55 if tgt == 0.0 else (0.18 if tgt < cur else 0.08)
        cur += (tgt - cur) * alpha
        if tgt == 0.0 and cur < 1e-4:
            cur = 0.0
        env[ci] = cur

    # Voss-McCartney pink noise state + 2-pole lowpass (~320 Hz) for soft room air
    b0 = b1 = b2 = b3 = b4 = b5 = b6 = 0.0
    lp_l = lp_r = 0.0
    lp_l2 = lp_r2 = 0.0
    lp_alpha = 0.042  # ~320 Hz cutoff at 48 kHz

    two_pi = 2.0 * math.pi
    f_d2 = 73.42
    f_a2 = 110.00
    f_f3 = 174.61
    f_lfo = 0.11

    print(f"Synthesizing D-minor sub-drone + room air ({total_sec:.2f}s, {n_samples} samples)...")
    os.makedirs(os.path.dirname(BED_WAV), exist_ok=True)
    with wave.open(BED_WAV, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)

        chunk_size = 24000
        for start in range(0, n_samples, chunk_size):
            end = min(n_samples, start + chunk_size)
            buf = bytearray((end - start) * 4)
            idx = 0
            for i in range(start, end):
                t = i / SR
                ci = min(n_ctrl - 1, int(t * ctrl_rate))
                g = env[ci]
                if g <= 1e-6:
                    # Exact digital silence during dead-air mutes
                    idx += 4
                    continue

                # Gentle fade-in at episode start
                if t < 1.2:
                    g *= t / 1.2

                lfo = 0.72 + 0.28 * math.sin(two_pi * f_lfo * t)
                # Stereo subtle detune for wide atmospheric depth
                d2_l = math.sin(two_pi * f_d2 * t)
                d2_r = math.sin(two_pi * (f_d2 + 0.14) * t + 0.4)
                a2_l = math.sin(two_pi * f_a2 * t + 0.2)
                a2_r = math.sin(two_pi * (f_a2 - 0.11) * t + 1.1)
                f3_l = math.sin(two_pi * f_f3 * t + 0.7)
                f3_r = math.sin(two_pi * (f_f3 + 0.09) * t + 2.0)

                drone_l = (0.48 * d2_l + 0.28 * a2_l + 0.16 * f3_l) * lfo
                drone_r = (0.48 * d2_r + 0.28 * a2_r + 0.16 * f3_r) * lfo

                # Pink noise (Paul Kellet filter) -> 2-pole lowpass (pure dark room air, no hiss)
                white = next(rng) * 2.0 - 1.0
                b0 = 0.99886 * b0 + white * 0.0555179
                b1 = 0.99332 * b1 + white * 0.0750759
                b2 = 0.96900 * b2 + white * 0.1538520
                b3 = 0.86650 * b3 + white * 0.3104856
                b4 = 0.55000 * b4 + white * 0.5329522
                b5 = -0.7616 * b5 - white * 0.0168980
                pink = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.045
                b6 = white * 0.115926

                lp_l += lp_alpha * (pink - lp_l)
                lp_l2 += lp_alpha * (lp_l - lp_l2)
                white2 = next(rng) * 2.0 - 1.0
                lp_r += lp_alpha * ((pink * 0.85 + white2 * 0.015) - lp_r)
                lp_r2 += lp_alpha * (lp_r - lp_r2)

                # Base level conservative (~-16 dBFS peak before FFmpeg mix)
                sl = (drone_l * 0.19 + lp_l2 * 0.42) * g
                sr_val = (drone_r * 0.19 + lp_r2 * 0.42) * g

                il = max(-32767, min(32767, int(sl * 32767)))
                ir = max(-32767, min(32767, int(sr_val * 32767)))
                struct.pack_into("<hh", buf, idx, il, ir)
                idx += 4
            wf.writeframes(buf)
    print(f"Wrote {BED_WAV} ({os.path.getsize(BED_WAV)} bytes)")


def build_mute_expr(dead_air_windows):
    if not dead_air_windows:
        return "1"
    conds = [f"between(t,{s:.4f},{e:.4f})" for s, e in dead_air_windows]
    return f"if({'+'.join(conds)},0,1)"


def build_duck_and_mute_expr(speech_windows, dead_air_windows, base_gain=1.0, duck_gain=0.10):
    mute_conds = "+".join(f"between(t,{s:.4f},{e:.4f})" for s, e in dead_air_windows)
    speech_conds = "+".join(f"between(t,{max(0.0, s - 0.12):.4f},{e + 0.15:.4f})" for s, e in speech_windows)
    return f"if({mute_conds},0,if({speech_conds},{duck_gain:.4f},{base_gain:.4f}))"


def run_ffmpeg_master(script):
    total_sec = float(script["total_duration_sec"])
    speech_windows = []
    voice_clips = []
    sfx_clips = []

    for sc in script["scenes"]:
        for cl in sc["audio_clips"]:
            s0 = float(cl["global_start_sec"])
            dur = float(cl["duration_sec"])
            speech_windows.append((s0, s0 + dur))
            voice_clips.append((os.path.join(ROOT, cl["file"]), s0))
        for sf in sc["sfx"]:
            sfx_clips.append(sf)

    dead_air_windows = [(float(w["start_sec"]), float(w["end_sec"])) for w in script["dead_air_windows"]]
    s13 = next(sc for sc in script["scenes"] if sc["id"] == "Scene13_MorningVerification")
    morning_window = (float(s13["start_sec"]), float(s13["start_sec"]) + float(s13["duration_sec"]))

    synthesize_dminor_bed(total_sec, speech_windows, dead_air_windows, morning_window)

    # Assemble FFmpeg command with all inputs
    inputs = ["-i", BED_WAV]
    room_tone_path = os.path.join(EP_DIR, "audio", "sfx", "room_tone.mp3")
    dark_amb_path = os.path.join(EP_DIR, "audio", "sfx", "dark_ambience.mp3")
    inputs += ["-stream_loop", "-1", "-i", room_tone_path]
    inputs += ["-stream_loop", "-1", "-i", dark_amb_path]

    voice_start_idx = 3
    for path, _ in voice_clips:
        inputs += ["-i", path]

    sfx_start_idx = voice_start_idx + len(voice_clips)
    for sf in sfx_clips:
        inputs += ["-i", os.path.join(ROOT, sf["file"])]

    mute_expr = build_mute_expr(dead_air_windows)
    duck_bed_expr = build_duck_and_mute_expr(speech_windows, dead_air_windows, base_gain=0.14, duck_gain=0.045)

    filters = []

    # 1. Bed bus: synthesized D-minor drone + Freesound room_tone + dark_ambience (low-passed, 2-4 kHz carved, ducked & hard-muted)
    filters.append(
        f"[0:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{total_sec:.4f},asetpts=PTS-STARTPTS,"
        f"equalizer=f=3000:t=q:w=1.2:g=-4,volume='{mute_expr}':eval=frame[bed_drone]"
    )
    filters.append(
        f"[1:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{total_sec:.4f},asetpts=PTS-STARTPTS,"
        f"lowpass=f=900,equalizer=f=3000:t=q:w=1.2:g=-4,volume='{duck_bed_expr}':eval=frame[bed_room]"
    )
    filters.append(
        f"[2:a]aformat=sample_rates=48000:channel_layouts=stereo,atrim=0:{total_sec:.4f},asetpts=PTS-STARTPTS,"
        f"lowpass=f=650,equalizer=f=3000:t=q:w=1.2:g=-4,volume='{duck_bed_expr}':eval=frame,volume=0.65[bed_dark]"
    )
    filters.append(
        "[bed_drone][bed_room][bed_dark]amix=inputs=3:duration=first:normalize=0,"
        f"volume='{mute_expr}':eval=frame[bed_bus]"
    )

    # 2. Voice bus: exact adelay placement + OpenMontage voice processing chain
    v_labels = []
    for i, (_, g_start) in enumerate(voice_clips):
        in_i = voice_start_idx + i
        delay_ms = int(round(g_start * 1000))
        lbl = f"v{i}"
        filters.append(
            f"[{in_i}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
            f"adelay={delay_ms}|{delay_ms},apad=whole_dur={total_sec:.4f},atrim=0:{total_sec:.4f}[{lbl}]"
        )
        v_labels.append(f"[{lbl}]")

    filters.append(
        f"{''.join(v_labels)}amix=inputs={len(v_labels)}:duration=first:normalize=0,"
        "highpass=f=85,equalizer=f=500:t=q:w=1.5:g=-1.5,equalizer=f=3000:t=q:w=1.2:g=2.0,"
        "acompressor=threshold=-22dB:ratio=3:attack=3:release=15:makeup=4dB,"
        f"volume='{mute_expr}':eval=frame[voice_bus]"
    )

    # 3. SFX bus: Freesound preview-hq-mp3 clips placed at exact timestamps, trimmed, faded, hard-muted on dead air
    s_labels = []
    for i, sf in enumerate(sfx_clips):
        in_i = sfx_start_idx + i
        delay_ms = int(round(float(sf["global_start_sec"]) * 1000))
        dur = float(sf["duration_sec"])
        fi = float(sf.get("fade_in", 0.05))
        fo = float(sf.get("fade_out", 0.25))
        fo_start = max(0.0, dur - fo)
        gain_db = float(sf["gain_db"])
        lbl = f"s{i}"
        filters.append(
            f"[{in_i}:a]aformat=sample_rates=48000:channel_layouts=stereo,"
            f"atrim=0:{dur:.3f},asetpts=PTS-STARTPTS,"
            f"afade=t=in:st=0:d={fi:.3f},afade=t=out:st={fo_start:.3f}:d={fo:.3f},"
            f"volume={gain_db:.1f}dB,adelay={delay_ms}|{delay_ms},"
            f"apad=whole_dur={total_sec:.4f},atrim=0:{total_sec:.4f}[{lbl}]"
        )
        s_labels.append(f"[{lbl}]")

    filters.append(
        f"{''.join(s_labels)}amix=inputs={len(s_labels)}:duration=first:normalize=0,"
        f"volume='{mute_expr}':eval=frame[sfx_bus]"
    )

    # 4. Master bus: Voice + Ducked Bed + SFX -> loudnorm (-14 LUFS, -1.5 dBTP, LRA 11) + hard safety limiter + final exact dead-air gate
    filters.append(
        "[voice_bus][bed_bus][sfx_bus]amix=inputs=3:duration=first:normalize=0,"
        "loudnorm=I=-14:TP=-1.5:LRA=11,"
        "alimiter=limit=0.83:level=0,"
        f"volume='{mute_expr}':eval=frame,"
        f"atrim=0:{total_sec:.4f},asetpts=PTS-STARTPTS[master_out]"
    )

    filter_complex = ";\n".join(filters)
    filter_script_path = os.path.join(EP_DIR, "audio", "mix_filtergraph.txt")
    with open(filter_script_path, "w") as f:
        f.write(filter_complex)

    cmd = [
        "ffmpeg", "-y",
        *inputs,
        "-filter_complex_script", filter_script_path,
        "-map", "[master_out]",
        "-c:a", "pcm_s16le",
        "-ar", "48000",
        "-ac", "2",
        MASTER_WAV,
    ]
    print("Running FFmpeg multi-track mastering...")
    subprocess.run(cmd, check=True)
    print(f"Master audio complete: {MASTER_WAV} ({os.path.getsize(MASTER_WAV)} bytes)")


if __name__ == "__main__":
    with open(SCRIPT_PATH) as f:
        script_data = json.load(f)
    run_ffmpeg_master(script_data)
