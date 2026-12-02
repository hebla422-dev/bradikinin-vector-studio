#!/usr/bin/env python3
"""
Muxes rendered Remotion video_raw.mp4 with mastered audio master_mix.wav into final_video.mp4
and runs mandatory QA checks:
- 1920x1080, 30 fps, h264 (yuv420p), aac 48000 Hz stereo
- max_volume <= -1.0 dB (zero clipping)
- Audio and video durations match cleanly within 4:30-5:30 target
- Narrator-slip dead-air window verified silent (< -60 dB) matching lamp dip
- Zero Math.random() calls in any TypeScript/TSX source file
"""
import json
import os
import re
import subprocess
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EP_DIR = os.path.join(ROOT, "episodes", "hallway-lag")
SCRIPT_PATH = os.path.join(EP_DIR, "script.json")
VIDEO_RAW = os.path.join(EP_DIR, "output", "video_raw.mp4")
MASTER_WAV = os.path.join(EP_DIR, "audio", "master_mix.wav")
FINAL_MP4 = os.path.join(EP_DIR, "output", "final_video.mp4")
QA_REPORT = os.path.join(EP_DIR, "output", "qa_report.json")


def run_capture(cmd):
    p = subprocess.run(cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, check=True)
    return p.stdout, p.stderr


def parse_volumedetect(stderr_text):
    max_m = re.search(r"max_volume:\s*([-\d\.]+)\s*dB", stderr_text)
    mean_m = re.search(r"mean_volume:\s*([-\d\.]+)\s*dB", stderr_text)
    return (
        float(max_m.group(1)) if max_m else None,
        float(mean_m.group(1)) if mean_m else None,
    )


def main():
    script = json.load(open(SCRIPT_PATH))
    os.makedirs(os.path.dirname(FINAL_MP4), exist_ok=True)

    # 1. Mux rendered video (-c:v copy) with mastered 48kHz stereo AAC 192k
    print("Muxing final_video.mp4...")
    subprocess.run([
        "ffmpeg", "-y",
        "-i", VIDEO_RAW,
        "-i", MASTER_WAV,
        "-map", "0:v:0",
        "-map", "1:a:0",
        "-c:v", "copy",
        "-c:a", "aac",
        "-b:a", "192k",
        "-ar", "48000",
        "-ac", "2",
        "-movflags", "+faststart",
        "-shortest",
        FINAL_MP4,
    ], check=True)

    # 2. ffprobe inspection
    probe_out, _ = run_capture([
        "ffprobe", "-v", "error",
        "-show_format", "-show_streams",
        "-of", "json", FINAL_MP4,
    ])
    probe = json.loads(probe_out)
    v_stream = next(s for s in probe["streams"] if s["codec_type"] == "video")
    a_stream = next(s for s in probe["streams"] if s["codec_type"] == "audio")

    width = int(v_stream["width"])
    height = int(v_stream["height"])
    pix_fmt = v_stream["pix_fmt"]
    v_codec = v_stream["codec_name"]
    fps_num, fps_den = map(int, v_stream["r_frame_rate"].split("/"))
    fps = round(fps_num / fps_den, 3)
    v_dur = float(v_stream.get("duration") or probe["format"]["duration"])

    a_codec = a_stream["codec_name"]
    sample_rate = int(a_stream["sample_rate"])
    channels = int(a_stream["channels"])
    a_dur = float(a_stream.get("duration") or probe["format"]["duration"])

    # 3. Full-track volumedetect
    _, vol_err = run_capture([
        "ffmpeg", "-i", FINAL_MP4, "-af", "volumedetect", "-f", "null", "-"
    ])
    max_vol, mean_vol = parse_volumedetect(vol_err)

    # 4. Dead-air silence verification at exact narrator-slip lamp dip window
    slip_win = next(w for w in script["dead_air_windows"] if w["reason"] == "narrator_slip_lamp_dip")
    check_start = slip_win["start_sec"] + 0.12
    check_dur = max(0.5, (slip_win["end_sec"] - slip_win["start_sec"]) - 0.24)
    _, slip_err = run_capture([
        "ffmpeg", "-ss", f"{check_start:.3f}", "-t", f"{check_dur:.3f}",
        "-i", FINAL_MP4, "-af", "volumedetect", "-f", "null", "-"
    ])
    slip_max_vol, slip_mean_vol = parse_volumedetect(slip_err)

    # 5. Determinism scan: zero Math.random() in any .ts / .tsx source file
    math_random_hits = []
    for base in [os.path.join(ROOT, "src"), os.path.join(EP_DIR, "src")]:
        for dirpath, _, filenames in os.walk(base):
            for fn in filenames:
                if fn.endswith((".ts", ".tsx")):
                    fp = os.path.join(dirpath, fn)
                    txt = open(fp).read()
                    if "Math.random" in txt:
                        math_random_hits.append(os.path.relpath(fp, ROOT))

    report = {
        "final_video": os.path.relpath(FINAL_MP4, ROOT),
        "file_size_bytes": os.path.getsize(FINAL_MP4),
        "video": {
            "codec": v_codec,
            "pixel_format": pix_fmt,
            "width": width,
            "height": height,
            "fps": fps,
            "duration_sec": round(v_dur, 3),
        },
        "audio": {
            "codec": a_codec,
            "sample_rate_hz": sample_rate,
            "channels": channels,
            "duration_sec": round(a_dur, 3),
            "max_volume_db": max_vol,
            "mean_volume_db": mean_vol,
        },
        "narrator_slip_dead_air": {
            "window_sec": [slip_win["start_sec"], slip_win["end_sec"]],
            "checked_max_volume_db": slip_max_vol,
            "checked_mean_volume_db": slip_mean_vol,
        },
        "determinism": {
            "math_random_occurrences": len(math_random_hits),
            "files": math_random_hits,
        },
        "checks": {},
    }

    checks = {
        "resolution_1920x1080": (width == 1920 and height == 1080),
        "fps_30": (abs(fps - 30.0) < 0.01),
        "video_h264_yuv420p": (v_codec == "h264" and pix_fmt == "yuv420p"),
        "audio_aac_48k_stereo": (a_codec == "aac" and sample_rate == 48000 and channels == 2),
        "duration_in_430_to_530": (270.0 <= v_dur <= 330.0),
        "av_duration_sync": (abs(v_dur - a_dur) <= 0.25),
        "no_clipping_max_le_minus_1db": (max_vol is not None and max_vol <= -1.0),
        "dead_air_narrator_slip_silent": (slip_mean_vol is not None and slip_mean_vol <= -60.0),
        "zero_math_random": (len(math_random_hits) == 0),
    }
    report["checks"] = checks
    report["all_passed"] = all(checks.values())

    with open(QA_REPORT, "w") as f:
        json.dump(report, f, indent=2)

    print(json.dumps(report, indent=2))
    if not report["all_passed"]:
        print("QA VERIFICATION FAILED!", file=sys.stderr)
        sys.exit(1)
    print("ALL MANDATORY QA CHECKS PASSED!")


if __name__ == "__main__":
    main()
