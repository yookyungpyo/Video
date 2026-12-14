#!/usr/bin/env python3
"""Check the supplied originals against asset_manifest.json (sha256, size) and copy them, byte for byte, to public/.

    python3 scripts/prepare_assets.py [folder with the unzipped material]     (default: source/WOORI_RM_v2)

Nothing is converted, resized or retouched: public/ui/*.png are the files of the package. A file that is missing or
whose hash differs stops the script — the film must not be built on anything but the originals.
Also writes src/data/assets.json (name → [width, height]) and checks that every image named in timeline.json exists.
"""
import hashlib
import json
import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SRC = os.path.abspath(sys.argv[1]) if len(sys.argv) > 1 else os.path.join(ROOT, "source", "WOORI_RM_v2")


def main():
    manifest = json.load(open(os.path.join(SRC, "asset_manifest.json"), encoding="utf-8"))
    bad, sizes = [], {}
    os.makedirs(os.path.join(ROOT, "public", "ui"), exist_ok=True)
    os.makedirs(os.path.join(ROOT, "public", "graphics"), exist_ok=True)
    for a in manifest:
        p = os.path.join(SRC, a["path"])
        if not os.path.exists(p):
            bad.append(f"missing   {a['path']}")
            continue
        digest = hashlib.sha256(open(p, "rb").read()).hexdigest()
        if digest != a["sha256"]:
            bad.append(f"hash      {a['path']}")
            continue
        name = os.path.basename(a["path"])
        shutil.copyfile(p, os.path.join(ROOT, "public", "ui", name))
        sizes[name[:-4]] = [a["width"], a["height"]]
    for f in sorted(os.listdir(os.path.join(SRC, "graphics"))):
        shutil.copyfile(os.path.join(SRC, "graphics", f), os.path.join(ROOT, "public", "graphics", f))
    timeline = json.load(open(os.path.join(SRC, "timeline.json"), encoding="utf-8"))
    for c in timeline:
        for m in c["original_mapping"]:
            if os.path.basename(m)[:-4] not in sizes:
                bad.append(f"unmapped  cut {c['cut']}: {m}")
    if bad:
        sys.exit("the originals do not match the manifest:\n  " + "\n  ".join(bad))
    json.dump(sizes, open(os.path.join(ROOT, "src", "data", "assets.json"), "w"), indent=0)
    shutil.copyfile(os.path.join(SRC, "timeline.json"), os.path.join(ROOT, "src", "data", "timeline.json"))
    used = sorted({os.path.basename(m)[:-4] for c in timeline for m in c["original_mapping"]})
    print(f"✔ {len(sizes)} originals match the manifest (sha256) and were copied unchanged; {len(used)} of them are mapped to cuts")
    print("  not mapped (spare, not used in the film): " + ", ".join(sorted(set(sizes) - set(used))))


if __name__ == "__main__":
    main()
