#!/usr/bin/env python3
"""Checks that need no render: the timeline, the image mapping of every cut, the subtitles, and how well the narration
would fit its cut.          python3 scripts/check_film.py            (writes output/check_report.txt, exit 1 on a failure)

Image mapping: the screens a cut shows are read from its source (src/scenes/SC0x.tsx) and compared with
`original_mapping` in timeline.json — a cut may show exactly the images mapped to it, no other, and none may be missing.
"""
import glob
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FPS, PACE = 30, 4.4            # PACE: syllables per second of a calm Korean narration (measured on earlier voice-overs)


def spoken(text):
    """a rough count of spoken syllables: Hangul syllables, digits and Latin words read aloud"""
    n = len(re.findall(r"[가-힣]", text))
    n += sum({"AI": 4, "Agent": 4, "MCP": 3, "RM": 2}.get(w, len(w)) for w in re.findall(r"[A-Za-z]+", text))
    n += 2 * len(re.findall(r"\d+", text))
    return n


def main():
    tl = json.load(open(os.path.join(ROOT, "src", "data", "timeline.json"), encoding="utf-8"))
    out, fail = [], []
    ok = lambda cond, msg: (out.append(("✔ " if cond else "✘ ") + msg), None if cond else fail.append(msg))

    total = sum(c["duration_frames"] for c in tl)
    ok(len(tl) == 42, f"42 cuts ({len(tl)})")
    ok(len({c['scene'] for c in tl}) == 9, f"9 scenes ({len({c['scene'] for c in tl})})")
    ok(total == 6660, f"6660 frames = 222 s at 30 fps ({total})")
    ok(all(tl[i]["start_frame"] + tl[i]["duration_frames"] == tl[i + 1]["start_frame"] for i in range(41)) and tl[0]["start_frame"] == 0, "cuts follow each other without gap or overlap")

    src = "\n".join(open(p, encoding="utf-8").read() for p in sorted(glob.glob(os.path.join(ROOT, "src", "scenes", "SC*.tsx"))))
    blocks = {int(m.group(1)): m.start() for m in re.finditer(r"export const C(\d+): React\.FC", src)}
    order = sorted(blocks.items(), key=lambda kv: kv[1])
    used_all = set()
    out.append("")
    out.append("cut  scene  frames  mapped in timeline.json        shown in the film              ")
    for i, (n, pos) in enumerate(order):
        body = src[pos: order[i + 1][1] if i + 1 < len(order) else len(src)]
        shown = set(re.findall(r'"(B-\d\d)"', body))
        if "`B-${31 + i}`" in body:
            shown |= {f"B-{k}" for k in range(31, 39)}
        c = tl[n - 1]
        mapped = {os.path.basename(m)[:-4] for m in c["original_mapping"]}
        used_all |= shown
        same = shown == mapped
        out.append(f"{'✔' if same else '✘'} {n:>2}  {c['scene']}  {c['duration_frames']:>5}   {', '.join(sorted(mapped)) or '— (concept cut)':<30} {', '.join(sorted(shown)) or '—'}")
        if not same:
            fail.append(f"cut {n}: mapped {sorted(mapped)} but shows {sorted(shown)}")
    ok(len(order) == 42, f"every cut has a component ({len(order)})")
    have = {os.path.basename(p)[:-4] for p in glob.glob(os.path.join(ROOT, "public", "ui", "*.png"))}
    out.append("")
    ok(used_all <= have, "every screen shown exists in public/ui")
    out.append(f"  spare originals, not mapped and not used: {', '.join(sorted(have - used_all))}")
    ok(not re.search(r"A-\d+|\.pptx?|conti", src, re.I), "no storyboard (A / PPT) image is referenced")

    srt = os.path.join(ROOT, "output", "woori_rm_agent.srt")
    if os.path.exists(srt):
        blocks_ = [b for b in open(srt, encoding="utf-8").read().strip().split("\n\n")]
        ok(len(blocks_) == 42 and all(b.split("\n", 2)[2] == tl[i]["narration"] for i, b in enumerate(blocks_)), "SRT: 42 entries, text identical to the narration in timeline.json")
    out.append("")
    out.append(f"narration fit (no voice file was supplied — estimate at {PACE} syllables per second):")
    for c in tl:
        need = spoken(c["narration"]) / PACE
        have_s = c["duration_frames"] / FPS
        mark = "tight (within ±0.3 s)" if need > have_s - 0.3 else ""
        if need > have_s + 0.3:
            mark = "LONGER THAN THE CUT at this pace"
        out.append(f"  cut {c['cut']:>2}  {have_s:4.1f} s  needs ≈ {need:4.1f} s  {mark}")
    report = "\n".join(out) + "\n"
    os.makedirs(os.path.join(ROOT, "output"), exist_ok=True)
    open(os.path.join(ROOT, "output", "check_report.txt"), "w", encoding="utf-8").write(report)
    print(report)
    if fail:
        sys.exit("FAILED:\n  " + "\n  ".join(fail))


if __name__ == "__main__":
    main()
