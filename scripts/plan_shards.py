#!/usr/bin/env python3
import argparse, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", required=True)
    args = ap.parse_args()
    d = json.load(open(os.path.join(ROOT, "episodes", args.episode, "script.json")))
    tf = int(d["total_frames"])
    q = tf // 4
    shards = [(0, q - 1), (q, 2 * q - 1), (2 * q, 3 * q - 1), (3 * q, tf - 1)]
    sc10 = next((s for s in d["scenes"] if "Scene10" in s["id"]), d["scenes"][-4])
    p0 = int(sc10["start_frame"]) + 30
    p1 = min(tf - 1, p0 + 449)
    gh_out = os.environ.get("GITHUB_OUTPUT")
    lines = [
        f"total_frames={tf}",
        f"peak_start={p0}",
        f"peak_end={p1}",
        *[f"shard_{i}={a}-{b}" for i, (a, b) in enumerate(shards)],
    ]
    if gh_out:
        with open(gh_out, "a") as f:
            for ln in lines:
                f.write(ln + "\n")
    print("\n".join(lines))

if __name__ == "__main__":
    main()
