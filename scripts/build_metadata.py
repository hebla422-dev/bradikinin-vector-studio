#!/usr/bin/env python3
"""Generates YouTube chapters, title options, description, credits.txt, and metadata.json."""
import argparse, json, os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def fmt_chapter(sec: float) -> str:
    s = int(round(sec))
    return f"{s // 60}:{s % 60:02d}"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", default="fridge-stops-humming")
    args = ap.parse_args()
    ep_dir = os.path.join(ROOT, "episodes", args.episode)
    script = json.load(open(os.path.join(ep_dir, "script.json")))
    man = json.load(open(os.path.join(ep_dir, "audio", "sfx", "freesound_manifest.json")))
    out_dir = os.path.join(ep_dir, "output")
    os.makedirs(out_dir, exist_ok=True)

    chapters = []
    for sc in script["scenes"]:
        chapters.append(f"{fmt_chapter(sc['start_sec'])} {sc['title']}")

    cc_lines = ["Audio Attributions (Freesound API v2 — CC0-First):"]
    for item in man.get("bgm", []) + man.get("sfx", []):
        lic = "CC0 1.0 Public Domain" if "zero" in item["license"] else f"CC-BY ({item['license']})"
        cc_lines.append(f"- \"{item['name']}\" by {item['username']} ({lic}) — {item['url']}")
    credits_txt = "\n".join(cc_lines) + "\n"
    open(os.path.join(out_dir, "credits.txt"), "w").write(credits_txt)

    titles = [
        script["title"],
        "5 Rules If Your Fridge Stops Humming After 2 AM",
        "Never Open the Fridge When the House Goes Quiet at 2 AM",
    ]
    desc = (
        f"{script['title']} — a quiet late-night survival briefing.\n\n"
        f"When the refrigerator motor shuts off after 2:00 AM, the house gets quiet enough for something downstairs to listen.\n\n"
        f"Chapters:\n" + "\n".join(chapters) + "\n\n"
        f"Did you spot the hidden detail in the kitchen scene?\n\n"
        f"{credits_txt}"
    )

    meta = {
        "episode_slug": script["episode_slug"],
        "title": script["title"],
        "title_options": titles,
        "duration_sec": script["total_duration_sec"],
        "ending_type": script["ending_type"],
        "mid_turn": script["mid_turn"],
        "anchor": script["anchor"],
        "chapters": chapters,
        "description": desc,
        "voice": script["voice_model"],
        "credits_count": len(man.get("bgm", [])) + len(man.get("sfx", [])),
        "cc0_count": sum(1 for x in man.get("bgm", []) + man.get("sfx", []) if "zero" in x["license"]),
    }
    json.dump(meta, open(os.path.join(out_dir, "metadata.json"), "w"), indent=2)
    print(f"Wrote metadata.json & credits.txt ({meta['cc0_count']}/{meta['credits_count']} CC0)")

if __name__ == "__main__":
    main()
