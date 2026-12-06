#!/usr/bin/env python3
"""Word-exact Whisper tiny.en caption aligner + audio-first timeline builder + .srt exporter."""
import argparse, difflib, json, math, os, re, subprocess, sys
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

def ffprobe_duration(path: str) -> float:
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=noprint_wrappers=1:nokey=1", path], text=True).strip())

def decode_16k_mono(path: str):
    raw = subprocess.check_output(
        ["ffmpeg", "-v", "error", "-i", path, "-f", "f32le", "-acodec", "pcm_f32le", "-ac", "1", "-ar", "16000", "-"])
    return np.frombuffer(raw, dtype=np.float32)

def norm_word(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())

def align_words(script_words, whisper_words, clip_dur):
    n = len(script_words)
    if n == 0: return []
    if not whisper_words:
        tot = sum(max(2, len(w)) for w in script_words)
        cur, out = 0.0, []
        for w in script_words:
            d = clip_dur * (max(2, len(w)) / tot)
            out.append({"word": w, "start": cur, "end": cur + d})
            cur += d
        return out
    sm = difflib.SequenceMatcher(None, [norm_word(w) for w in script_words], [norm_word(x["word"]) for x in whisper_words], autojunk=False)
    starts, ends = [None] * n, [None] * n
    for b in sm.get_matching_blocks():
        for k in range(b.size):
            starts[b.a + k] = float(whisper_words[b.b + k]["start"])
            ends[b.a + k] = float(whisper_words[b.b + k]["end"])
    matched = [i for i in range(n) if starts[i] is not None]
    if not matched: return align_words(script_words, [], clip_dur)
    if matched[0] > 0:
        t1 = max(0.05, starts[matched[0]])
        for i in range(matched[0]):
            starts[i] = t1 * (i / matched[0]); ends[i] = t1 * ((i + 1) / matched[0])
    for pos in range(len(matched) - 1):
        a, b = matched[pos], matched[pos + 1]
        if b > a + 1:
            t0, t1 = ends[a], max(ends[a] + 0.04, starts[b])
            span = b - a - 1
            for k in range(1, b - a):
                starts[a + k] = t0 + (t1 - t0) * ((k - 1) / span)
                ends[a + k] = t0 + (t1 - t0) * (k / span)
    if matched[-1] < n - 1:
        t0, t1 = ends[matched[-1]], max(ends[matched[-1]] + 0.1, clip_dur)
        span = (n - 1) - matched[-1]
        for k in range(1, span + 1):
            starts[matched[-1] + k] = t0 + (t1 - t0) * ((k - 1) / span)
            ends[matched[-1] + k] = t0 + (t1 - t0) * (k / span)
    return [{"word": w, "start": max(0.0, min(clip_dur, starts[i])), "end": max(starts[i] + 0.04, min(clip_dur, ends[i]))}
            for i, w in enumerate(script_words)]

def wrap_two(words, max_c=42):
    t = " ".join(words)
    if len(t) <= max_c: return [t]
    best, bs = None, 1e9
    for sp in range(1, len(words)):
        l1, l2 = " ".join(words[:sp]), " ".join(words[sp:])
        if len(l1) <= max_c and len(l2) <= max_c and abs(len(l1) - len(l2)) < bs:
            bs = abs(len(l1) - len(l2)); best = [l1, l2]
    return best

def chunk_cues(aligned, max_c=42, max_tot=76):
    cues, cur = [], []
    def flush():
        nonlocal cur
        if not cur: return
        lines = wrap_two([x["word"] for x in cur], max_c)
        if lines is None:
            mid = max(1, len(cur) // 2)
            parts = (cur[:mid], cur[mid:]); cur = []
            for p in parts:
                pl = wrap_two([x["word"] for x in p], max_c) or [" ".join(x["word"] for x in p)[:max_c]]
                cues.append({"lines": pl, "start": p[0]["start"], "end": p[-1]["end"]})
            return
        cues.append({"lines": lines, "start": cur[0]["start"], "end": cur[-1]["end"]}); cur = []
    for w in aligned:
        cand = cur + [w]
        ws = [x["word"] for x in cand]
        ct = " ".join(ws)
        cd = cand[-1]["end"] - cand[0]["start"]
        if (len(ct) > max_tot or wrap_two(ws, max_c) is None) and cur:
            flush(); cur = [w]
        else:
            cur = cand
            if re.search(r"[.!?]$", w["word"]) and (len(ct) >= 18 or cd >= 1.15): flush()
            elif w["word"].endswith(",") and len(ct) >= 44: flush()
    flush()
    return cues

def srt_ts(s):
    ms = max(0, int(round(s * 1000)))
    return f"{ms//3600000:02d}:{(ms%3600000)//60000:02d}:{(ms%60000)//1000:02d},{ms%1000:03d}"

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", required=True)
    args = ap.parse_args()
    ep_dir = os.path.join(ROOT, "episodes", args.episode)
    sp = os.path.join(ep_dir, "script.json")
    script = json.load(open(sp))
    fps = int(script.get("fps", 30))

    from faster_whisper import WhisperModel
    model = WhisperModel("tiny.en", device="cpu", compute_type="int8")

    gf = 0
    dead_air, lamp_dips, srt_rows = [], [], []
    srt_i = 1

    for sc in script["scenes"]:
        pad_b = float(sc.get("padding_before_sec", 0.20))
        pad_a = float(sc.get("padding_after_sec", 0.45))
        dgap = float(sc.get("dead_air_gap_sec", 0.0))
        lc = pad_b
        aclips, caps = [], []

        for ci, cl in enumerate(sc["clips"]):
            cid = cl["clip_id"]
            rel = f"episodes/{args.episode}/audio/voice/vo_{cid}.mp3"
            abs_p = os.path.join(ROOT, rel)
            dur = ffprobe_duration(abs_p)
            segs, _ = model.transcribe(decode_16k_mono(abs_p), language="en", word_timestamps=True, vad_filter=False)
            ww = [{"word": w.word.strip(), "start": w.start, "end": w.end} for s in segs if s.words for w in s.words]
            aligned = align_words(cl["text"].split(), ww, dur)
            raw = chunk_cues(aligned)

            ls, gs = lc, (gf / fps) + lc
            aclips.append({
                "clip_id": cid, "file": rel, "text": cl["text"],
                "local_start_sec": round(ls, 4), "global_start_sec": round(gs, 4),
                "duration_sec": round(dur, 4), "speed": sc["tts_speed"],
            })
            ccues = []
            for rc in raw:
                cs, ce = ls + rc["start"], ls + rc["end"]
                chars = sum(len(l) for l in rc["lines"])
                md = max(1.10, chars / 21.0)
                if ce - cs < md: ce = min(ls + dur + 0.18, cs + md)
                ccues.append({"lines": rc["lines"], "start_sec": cs, "end_sec": ce, "crimson": bool(cl.get("crimson", False))})
            mgap = 2.0 / fps
            for k in range(len(ccues) - 1):
                if ccues[k]["end_sec"] > ccues[k + 1]["start_sec"] - mgap:
                    ccues[k]["end_sec"] = max(ccues[k]["start_sec"] + 0.75, ccues[k + 1]["start_sec"] - mgap)
            for cc in ccues:
                cc["start_sec"] = round(cc["start_sec"], 3)
                cc["end_sec"] = round(cc["end_sec"], 3)
                cc["start_frame"] = int(round(cc["start_sec"] * fps))
                cc["end_frame"] = int(round(cc["end_sec"] * fps))
                caps.append(cc)
                srt_rows.append((srt_i, (gf / fps) + cc["start_sec"], (gf / fps) + cc["end_sec"], cc["lines"]))
                srt_i += 1
            lc += dur
            if dgap > 0 and ci == 0 and len(sc["clips"]) > 1:
                gls, gle = lc, lc + dgap
                dead_air.append({
                    "reason": "live_update_lamp_dip", "scene_id": sc["id"],
                    "local_start_sec": round(gls, 4), "local_end_sec": round(gle, 4),
                    "start_sec": round((gf / fps) + gls, 4), "end_sec": round((gf / fps) + gle, 4),
                })
                lamp_dips.append({"scene_id": sc["id"], "local_start_sec": round(gls, 4), "local_end_sec": round(gle, 4), "min_opacity": 0.56})
                sc["camera_freeze_window"] = [round(gls, 4), round(gle, 4)]
                lc += dgap

        sframes = int(math.ceil((lc + pad_a) * fps))
        sdur = sframes / fps

        if sc.get("final_dead_air_sec"):
            dls = lc + 0.12
            dead_air.append({
                "reason": "final_reveal_silence", "scene_id": sc["id"],
                "local_start_sec": round(dls, 4), "local_end_sec": round(sdur, 4),
                "start_sec": round((gf / fps) + dls, 4), "end_sec": round((gf / fps) + sdur, 4),
            })
        if sc["id"] == "Scene06_Rule4DimLamp":
            lamp_dips.append({"scene_id": sc["id"], "local_start_sec": round(sdur * 0.62, 3), "local_end_sec": round(sdur * 0.62 + 1.5, 3), "min_opacity": 0.64})
        elif sc["id"] == "Scene08_ColdPillow":
            lamp_dips.append({"scene_id": sc["id"], "local_start_sec": 11.35, "local_end_sec": 12.95, "min_opacity": 0.61})

        for sf in sc.get("sfx", []):
            sfl = min(float(sf["local_sec"]), max(0.2, sdur - 1.2))
            if sc["id"] == "Scene10_LiveUpdate":
                daw = dead_air[-1]
                if sf["id"] == "bulb_buzz_click": sfl = max(0.5, daw["local_start_sec"] - 0.55)
                elif sf["id"] == "basement_latch_soft": sfl = daw["local_end_sec"] + 2.8
            elif sc["id"] == "Scene14_RevealC_HiddenPurpose":
                sfl = min(sfl, max(1.0, lc - 1.4))
            sf["local_sec"] = round(sfl, 3)
            sf["global_start_sec"] = round((gf / fps) + sfl, 3)

        sc.update({
            "start_frame": gf, "duration_frames": sframes,
            "start_sec": round(gf / fps, 4), "duration_sec": round(sdur, 4),
            "audio_clips": aclips, "captions": caps,
        })
        gf += sframes

    script["total_frames"] = gf
    script["total_duration_sec"] = round(gf / fps, 4)
    script["dead_air_windows"] = dead_air
    script["lamp_dip_windows"] = lamp_dips
    json.dump(script, open(sp, "w"), indent=2)

    out_dir = os.path.join(ep_dir, "output")
    os.makedirs(out_dir, exist_ok=True)
    with open(os.path.join(out_dir, "subtitles.srt"), "w") as f:
        for i, gs, ge, lines in srt_rows:
            f.write(f"{i}\n{srt_ts(gs)} --> {srt_ts(ge)}\n" + "\n".join(lines) + "\n\n")
    rev_d = sum(s["duration_sec"] for s in script["scenes"][-3:])
    print(f"ALIGNED: {script['total_duration_sec']:.2f}s ({gf} frames), reveal={rev_d:.2f}s, {len(srt_rows)} SRT cues")

if __name__ == "__main__":
    main()
