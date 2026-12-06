#!/usr/bin/env python3
"""
Gate C Mandatory Final QA & Muxing:
- Muxes video_raw.mp4 + master_mix.wav -> output/final_video.mp4
- Verifies Gates 0, A, and B logged 0 errors in qa/qa_report.json
- Video: 1920x1080, 30.0 fps, h264, yuv420p, runtime 270s-330s
- Audio: aac, 48000 Hz, stereo, A/V diff <= 0.20s, max_volume <= -1.0 dB, integrated loudness -14.0 +/- 0.8 LUFS
- True Dead-Air Silence: EVERY window in dead_air_windows measures mean_volume <= -60.0 dB
- Visual Sanity Guard: 1 mid-scene frame per scene from final_video.mp4 asserts 0.015 <= mean_luma <= 0.45
- Code-Only Determinism Scan: zero Math.random() in executable .ts/.tsx code (comments stripped)
- Zero Leaked Secrets Scan: confirms zero API keys in tracked repo files
"""
import argparse, json, os, re, subprocess, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def run_cap(cmd):
    p = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, check=True)
    return p.stdout, p.stderr


def parse_vol(stderr_txt):
    mx = re.search(r"max_volume:\s*([-\d\.]+)\s*dB", stderr_txt)
    mn = re.search(r"mean_volume:\s*([-\d\.]+)\s*dB", stderr_txt)
    return (float(mx.group(1)) if mx else None, float(mn.group(1)) if mn else None)


def strip_ts_comments(code: str) -> str:
    code = re.sub(r"/\*[\s\S]*?\*/", "", code)
    code = re.sub(r"//.*", "", code)
    return code


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", default="fridge-stops-humming")
    args = ap.parse_args()

    ep_dir = os.path.join(ROOT, "episodes", args.episode)
    script = json.load(open(os.path.join(ep_dir, "script.json")))
    video_raw = os.path.join(ep_dir, "output", "video_raw.mp4")
    master_wav = os.path.join(ep_dir, "audio", "master_mix.wav")
    final_mp4 = os.path.join(ep_dir, "output", "final_video.mp4")
    qa_path = os.path.join(ep_dir, "qa", "qa_report.json")
    os.makedirs(os.path.dirname(final_mp4), exist_ok=True)
    os.makedirs(os.path.dirname(qa_path), exist_ok=True)

    # 1. Mux final_video.mp4 (-c:v copy + AAC 192k 48kHz stereo + faststart)
    print("Muxing final_video.mp4...", flush=True)
    subprocess.run([
        "ffmpeg", "-y", "-i", video_raw, "-i", master_wav,
        "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2",
        "-movflags", "+faststart", "-shortest", final_mp4,
    ], check=True)

    # 2. ffprobe video & audio stream metadata
    probe_out, _ = run_cap([
        "ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", final_mp4
    ])
    probe = json.loads(probe_out)
    vs = next(s for s in probe["streams"] if s["codec_type"] == "video")
    aus = next(s for s in probe["streams"] if s["codec_type"] == "audio")

    w, h = int(vs["width"]), int(vs["height"])
    pix_fmt, v_codec = vs["pix_fmt"], vs["codec_name"]
    fn, fd = map(int, vs["r_frame_rate"].split("/"))
    fps = round(fn / fd, 3)
    v_dur = float(vs.get("duration") or probe["format"]["duration"])

    a_codec, sr, ch = aus["codec_name"], int(aus["sample_rate"]), int(aus["channels"])
    a_dur = float(aus.get("duration") or probe["format"]["duration"])

    # 3. Full-track volumedetect & integrated LUFS
    _, vol_err = run_cap(["ffmpeg", "-i", final_mp4, "-af", "volumedetect", "-f", "null", "-"])
    max_vol, mean_vol = parse_vol(vol_err)

    _, ln_err = run_cap([
        "ffmpeg", "-i", final_mp4, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"
    ])
    m_ln = re.search(r'\{\s*"input_i"[\s\S]*?\}', ln_err)
    lufs_i = float(json.loads(m_ln.group(0))["input_i"]) if m_ln else None

    # 4. True Dead-Air Silence Check on EVERY window in dead_air_windows
    da_results = []
    all_da_silent = True
    for win in script["dead_air_windows"]:
        cs = float(win["start_sec"]) + 0.14
        cd = max(0.4, (float(win["end_sec"]) - float(win["start_sec"])) - 0.28)
        _, derr = run_cap([
            "ffmpeg", "-ss", f"{cs:.3f}", "-t", f"{cd:.3f}",
            "-i", final_mp4, "-af", "volumedetect", "-f", "null", "-"
        ])
        dmax, dmean = parse_vol(derr)
        ok = dmean is not None and dmean <= -60.0
        if not ok:
            all_da_silent = False
        da_results.append({
            "reason": win["reason"], "scene_id": win["scene_id"],
            "window_sec": [win["start_sec"], win["end_sec"]],
            "max_db": dmax, "mean_db": dmean, "passed": ok,
        })

    # 5. Visual Sanity / Blank-Frame Guard: 1 mid-scene frame per scene -> 0.015 <= mean_luma <= 0.45
    luma_results = []
    all_luma_ok = True
    for sc in script["scenes"]:
        mid_t = float(sc["start_sec"]) + float(sc["duration_sec"]) * 0.50
        raw = subprocess.check_output([
            "ffmpeg", "-v", "error", "-ss", f"{mid_t:.3f}", "-i", final_mp4,
            "-frames:v", "1", "-vf", "scale=320:180,format=gray", "-f", "rawvideo", "-"
        ])
        arr = np.frombuffer(raw, dtype=np.uint8)
        mean_luma = float(np.mean(arr) / 255.0) if arr.size else 0.0
        ok = 0.015 <= mean_luma <= 0.45
        if not ok:
            all_luma_ok = False
        luma_results.append({"scene_id": sc["id"], "t_sec": round(mid_t, 2), "mean_luma": round(mean_luma, 4), "passed": ok})

    # 6. Code-Only Determinism Scan (comments stripped)
    rand_hits = []
    for base in [os.path.join(ROOT, "src"), os.path.join(ep_dir, "src")]:
        for dp, _, fns in os.walk(base):
            for fn in fns:
                if fn.endswith((".ts", ".tsx")):
                    fp = os.path.join(dp, fn)
                    clean = strip_ts_comments(open(fp).read())
                    if "Math.random" in clean:
                        rand_hits.append(os.path.relpath(fp, ROOT))

    # 7. Zero Leaked Secrets Scan across tracked repo files
    secret_patterns = [
        re.compile(r"sk-fish-[A-Za-z0-9_\-]{12,}"),
        re.compile(r"FREESOUND_API_KEY\s*=\s*['\"][A-Za-z0-9]{20,}['\"]"),
        re.compile(r"FISH_AUDIO_API_KEY\s*=\s*['\"][A-Za-z0-9_\-]{20,}['\"]"),
    ]
    secret_hits = []
    for dp, dns, fns in os.walk(ROOT):
        dns[:] = [d for d in dns if d not in (".git", "node_modules", "__pycache__")]
        for fn in fns:
            if fn.endswith((".ts", ".tsx", ".py", ".json", ".yml", ".yaml", ".md", ".txt", ".srt")):
                fp = os.path.join(dp, fn)
                try:
                    txt = open(fp, errors="ignore").read()
                except Exception:
                    continue
                for pat in secret_patterns:
                    if pat.search(txt):
                        secret_hits.append(os.path.relpath(fp, ROOT))
                        break

    # 8. Prior Gates 0, A, B verification
    report = json.load(open(qa_path)) if os.path.exists(qa_path) else {}
    g0_ok = bool(report.get("gate_0_script_lint", {}).get("passed", False))
    ga_ok = bool(report.get("gate_a_geometry_ik", {}).get("passed", False))
    gb_ok = bool(report.get("gate_b_spline_sweep", {}).get("passed", False))

    checks = {
        "gate_0_passed": g0_ok,
        "gate_a_passed": ga_ok,
        "gate_b_passed": gb_ok,
        "resolution_1920x1080": (w == 1920 and h == 1080),
        "fps_30": (abs(fps - 30.0) < 0.01),
        "video_h264_yuv420p": (v_codec == "h264" and pix_fmt == "yuv420p"),
        "runtime_270_to_330": (270.0 <= v_dur <= 330.0),
        "audio_aac_48k_stereo": (a_codec == "aac" and sr == 48000 and ch == 2),
        "av_sync_le_0_20s": (abs(v_dur - a_dur) <= 0.20),
        "no_clipping_max_le_minus_1db": (max_vol is not None and max_vol <= -1.0),
        "lufs_minus_14_pm_0_8": (lufs_i is not None and abs(lufs_i - (-14.0)) <= 0.8),
        "all_dead_air_windows_le_minus_60db": all_da_silent,
        "visual_sanity_luma_0_015_to_0_45": all_luma_ok,
        "zero_math_random_in_code": (len(rand_hits) == 0),
        "zero_leaked_secrets": (len(secret_hits) == 0),
    }

    report["gate_c_final_qa"] = {
        "passed": all(checks.values()),
        "error_count": sum(1 for v in checks.values() if not v),
        "final_video": os.path.relpath(final_mp4, ROOT),
        "file_size_bytes": os.path.getsize(final_mp4),
        "video": {"codec": v_codec, "pix_fmt": pix_fmt, "width": w, "height": h, "fps": fps, "duration_sec": round(v_dur, 3)},
        "audio": {"codec": a_codec, "sample_rate": sr, "channels": ch, "duration_sec": round(a_dur, 3),
                  "max_volume_db": max_vol, "mean_volume_db": mean_vol, "integrated_lufs": lufs_i},
        "dead_air_checks": da_results,
        "visual_sanity_luma": luma_results,
        "determinism_hits": rand_hits,
        "leaked_secret_hits": secret_hits,
        "checks": checks,
    }
    report["all_gates_passed"] = report["gate_c_final_qa"]["passed"]

    json.dump(report, open(qa_path, "w"), indent=2)
    # Also copy qa_report.json to output/qa_report.json for Release packaging
    json.dump(report, open(os.path.join(ep_dir, "output", "qa_report.json"), "w"), indent=2)

    print(json.dumps(report["gate_c_final_qa"], indent=2))
    if not report["all_gates_passed"]:
        print("GATE C QA VERIFICATION FAILED!", file=sys.stderr)
        sys.exit(1)
    print("ALL 4 GATES (0, A, B, C) PASSED WITH 0 ERRORS!")


if __name__ == "__main__":
    main()
