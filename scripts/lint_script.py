#!/usr/bin/env python3
"""Gate 0: Pre-TTS Script Lint."""
import argparse, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BANNED_WORDS = [
    "hertz", "hz", "infrasound", "frequency", "frequencies", "waveforms", "waveform",
    "resonance", "resonant", "acoustic", "acoustics", "optical", "containment",
    "protocol", "protocols", "deviation", "deviations", "exhalations", "exhalation",
    "lockstep", "plumb", "municipal", "composure", "cadence", "calibration",
    "anomalous", "anomaly", "biometric", "barometric", "decibel", "decibels",
    "phenomenon", "phenomena", "substrate", "threshold", "perimeter", "vector"
]
BANNED_PHRASES = [
    "thank you for your cooperation",
    "apologies. that phrasing was unapproved",
    "that phrasing was unapproved",
    "stay safe",
]

def count_words(t): return len(re.findall(r"[A-Za-z0-9']+", t))
def split_sentences(t): return [p.strip() for p in re.split(r"[.!?]+", t) if count_words(p) > 0]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", required=True)
    args = ap.parse_args()
    ep_dir = os.path.join(ROOT, "episodes", args.episode)
    script = json.load(open(os.path.join(ep_dir, "script.json")))
    slog_p = os.path.join(ROOT, "episodes", "series_log.json")
    slog = json.load(open(slog_p)) if os.path.exists(slog_p) else {"episodes": []}
    qa_dir = os.path.join(ep_dir, "qa")
    os.makedirs(qa_dir, exist_ok=True)
    qa_path = os.path.join(qa_dir, "qa_report.json")

    errors = []
    scenes = script.get("scenes", [])
    if not (14 <= len(scenes) <= 16): errors.append(f"Scene count {len(scenes)} not in 14..16")
    parts = [" ".join(c["text"] for c in sc["clips"]) if "clips" in sc else sc.get("narration", "") for sc in scenes]
    full_text = " ".join(parts)
    total_words = count_words(full_text)
    if not (650 <= total_words <= 800): errors.append(f"Total words {total_words} outside 650..800")
    sents = split_sentences(full_text)
    slens = [count_words(s) for s in sents]
    avg_len = sum(slens) / max(1, len(slens))
    if avg_len > 18.0: errors.append(f"Avg sentence length {avg_len:.2f} > 18")
    low = full_text.lower()
    hits = [w for w in BANNED_WORDS if re.search(rf"\b{re.escape(w)}\b", low)] + [p for p in BANNED_PHRASES if p in low]
    if hits: errors.append(f"Banned jargon/phrases: {hits}")
    if len(str(script.get("hidden_logic", "")).strip()) < 25: errors.append("Missing hidden_logic")
    ee = script.get("easter_egg")
    if not isinstance(ee, dict) or not ee.get("scene_id") or not ee.get("description"):
        errors.append("Missing easter_egg")
    clues = script.get("clues", [])
    if len(clues) < 2: errors.append("Need >=2 clues")
    final3_ids = {s["id"] for s in scenes[-3:]}
    early_ids = {s["id"] for s in scenes[1:6]}
    for cl in clues:
        if cl.get("planted_in") not in early_ids: errors.append(f"Clue {cl.get('id')} not planted early")
        if cl.get("paid_off_in") not in final3_ids: errors.append(f"Clue {cl.get('id')} not paid off in final 3")
    rev_words = count_words(" ".join(parts[-3:]))
    if not (88 <= rev_words <= 125): errors.append(f"Reveal words {rev_words} outside 88..125")
    prior = [e for e in slog.get("episodes", []) if e.get("episode_slug") != args.episode]
    if prior:
        prev = prior[-1]
        for k in ("ending_type", "mid_turn", "anchor"):
            if script.get(k) == prev.get(k):
                errors.append(f"{k} repeats previous episode")

    gate_0 = {
        "passed": len(errors) == 0,
        "error_count": len(errors),
        "errors": errors,
        "metrics": {
            "scene_count": len(scenes),
            "total_words": total_words,
            "reveal_3_scene_words": rev_words,
            "avg_sentence_words": round(avg_len, 2),
            "max_sentence_words": max(slens) if slens else 0,
            "clues_count": len(clues),
        },
    }
    rep = json.load(open(qa_path)) if os.path.exists(qa_path) else {}
    rep["gate_0_script_lint"] = gate_0
    json.dump(rep, open(qa_path, "w"), indent=2)
    print(json.dumps(gate_0, indent=2))
    if errors: sys.exit(1)

if __name__ == "__main__":
    main()
