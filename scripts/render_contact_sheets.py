#!/usr/bin/env python3
"""
Gate B Contact Sheet Generator:
Renders 3 still frames per scene (20%, 55%, 85%) via `npx remotion still`,
stamps S01..S14 cleanly in a dark top margin OUTSIDE the frame, and tiles
them into qa/contact_sheet_part1.png (S01-S07) and qa/contact_sheet_part2.png (S08-S14).
"""
import argparse, concurrent.futures, json, os, subprocess
from PIL import Image, ImageDraw

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def render_still(frame_num: int, out_png: str):
    subprocess.run([
        "npx", "remotion", "still", "src/index.ts", "EpisodeComposition", out_png,
        f"--frame={frame_num}", "--image-format=png", "--log=error",
    ], cwd=ROOT, check=True)


def build_sheet(panels, out_path):
    # 3 columns (20%, 55%, 85%) x N rows, each tile 480x270 + 26px top margin outside frame
    tw, th, margin_top, pad = 480, 270, 26, 12
    rows = len(panels)
    W = pad + 3 * (tw + pad)
    H = pad + rows * (th + margin_top + pad)
    sheet = Image.new("RGB", (W, H), (5, 7, 10))
    draw = ImageDraw.Draw(sheet)

    for r, (label, paths) in enumerate(panels):
        y0 = pad + r * (th + margin_top + pad)
        for c, (pct_lbl, p) in enumerate(paths):
            x0 = pad + c * (tw + pad)
            draw.text((x0 + 4, y0 + 5), f"{label}  [{pct_lbl}]", fill=(165, 192, 218))
            im = Image.open(p).convert("RGB").resize((tw, th), Image.Resampling.LANCZOS)
            sheet.paste(im, (x0, y0 + margin_top))
    sheet.save(out_path, optimize=True)
    print(f"Saved contact sheet: {out_path} ({W}x{H})")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--episode", default="fridge-stops-humming")
    args = ap.parse_args()
    ep_dir = os.path.join(ROOT, "episodes", args.episode)
    script = json.load(open(os.path.join(ep_dir, "script.json")))
    tmp_dir = os.path.join(ep_dir, "qa", "_stills")
    os.makedirs(tmp_dir, exist_ok=True)

    tasks = []
    scene_panels = []
    for idx, sc in enumerate(script["scenes"]):
        s_tag = f"S{idx+1:02d} {sc['id']}"
        sf = int(sc["start_frame"])
        df = int(sc["duration_frames"])
        row_items = []
        for frac, plbl in [(0.20, "20%"), (0.55, "55%"), (0.85, "85%")]:
            fr = sf + int(round((df - 1) * frac))
            out_p = os.path.join(tmp_dir, f"s{idx+1:02d}_{plbl.replace('%','')}.png")
            tasks.append((fr, out_p))
            row_items.append((plbl, out_p))
        scene_panels.append((s_tag, row_items))

    print(f"Rendering {len(tasks)} Gate B contact sheet stills in parallel...", flush=True)
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as ex:
        list(ex.map(lambda t: render_still(t[0], t[1]), tasks))

    mid = (len(scene_panels) + 1) // 2
    build_sheet(scene_panels[:mid], os.path.join(ep_dir, "qa", "contact_sheet_part1.png"))
    build_sheet(scene_panels[mid:], os.path.join(ep_dir, "qa", "contact_sheet_part2.png"))

    # Clean up individual temp PNGs
    for _, p in tasks:
        if os.path.exists(p):
            os.remove(p)
    try:
        os.rmdir(tmp_dir)
    except OSError:
        pass


if __name__ == "__main__":
    main()
