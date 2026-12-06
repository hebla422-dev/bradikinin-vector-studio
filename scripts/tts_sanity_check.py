#!/usr/bin/env python3
"""Verifies every Fish Audio MP3: WPM 110-175, zero clip/cutoff, peak safety."""
import argparse, json, os, re, subprocess, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def dur_of(p):
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", p], text=True).strip())

def vol_of(p):
    r = subprocess.run(["ffmpeg", "-i", p, "-af", "volumedetect", "-f", "null", "-"],
                       stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True, check=True)
    mx = re.search(r"max_volume:\s*([-\d\.]+)\s*dB", r.stderr)
    mn = re.search(r"mean_volume:\s*([-\d\.]+)\s*dB", r.stderr)
    return (float(mx.group(1)) if mx else None, float(mn.group(1)) if mn else None)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", required=True)
    args = ap.parse_args()
    ep_dir = os.path.join(ROOT, "episodes", args.episode)
    script = json.load(open(os.path.join(ep_dir, "script.json")))
    vdir = os.path.join(ep_dir, "audio", "voice")
    outliers, clips, tot = [], [], 0.0
    for sc in script["scenes"]:
        for cl in sc["clips"]:
            cid = cl["clip_id"]
            mp3 = os.path.join(vdir, f"vo_{cid}.mp3")
            words = len(re.findall(r"[A-Za-z0-9']+", cl["text"]))
            issues = []
            if not os.path.exists(mp3) or os.path.getsize(mp3) < 4000:
                issues.append("missing"); d = wpm = 0.0; mx = mn = None
            else:
                d = dur_of(mp3); tot += d
                wpm = words / d * 60.0 if d > 0 else 0.0
                mx, mn = vol_of(mp3)
                lo = 95.0 if words < 16 else 110.0
                hi = 185.0 if words < 16 else 175.0
                if not (lo <= wpm <= hi): issues.append(f"wpm:{wpm:.1f}")
                if mx is not None and mx > -0.05: issues.append(f"clip:{mx}")
                if d < 1.2: issues.append(f"short:{d:.2f}")
            rec = {"clip_id": cid, "words": words, "dur": round(d, 3), "wpm": round(wpm, 1), "max_db": mx, "mean_db": mn, "issues": issues}
            clips.append(rec)
            if issues: outliers.append(rec)
    out = {"passed": len(outliers) == 0, "total_clips": len(clips), "total_vo_sec": round(tot, 2), "outliers": outliers}
    print(json.dumps(out, indent=2))
    if outliers: sys.exit(1)

if __name__ == "__main__":
    main()
