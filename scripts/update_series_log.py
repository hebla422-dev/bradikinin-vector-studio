#!/usr/bin/env python3
import argparse, datetime, json, os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", required=True)
    args = ap.parse_args()
    sc = json.load(open(os.path.join(ROOT, "episodes", args.episode, "script.json")))
    lp = os.path.join(ROOT, "episodes", "series_log.json")
    log = json.load(open(lp)) if os.path.exists(lp) else {"studio": "bradikinin-vector-studio", "version": "7.0", "episodes": []}
    if not any(e.get("episode_slug") == args.episode for e in log["episodes"]):
        log["episodes"].append({
            "episode_slug": args.episode,
            "title": sc["title"],
            "date": datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%d"),
            "ending_type": sc["ending_type"],
            "mid_turn": sc["mid_turn"],
            "anchor": sc["anchor"],
            "rooms": sc["rooms"],
            "closing_line": sc["closing_line"],
        })
        json.dump(log, open(lp, "w"), indent=2)
        print(f"Appended {args.episode} to series_log.json")
    else:
        print(f"{args.episode} already present in series_log.json")

if __name__ == "__main__":
    main()
