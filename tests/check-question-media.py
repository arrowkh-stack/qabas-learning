"""Check media from a browser inventory. Whitespace flags require visual review."""
import argparse
import json
from pathlib import Path
from xml.etree import ElementTree
from PIL import Image, ImageChops


def check(root, files):
    result = {"missing": [], "invalid": [], "wide_margins": [], "low_resolution": []}
    for name in files:
        item = root / name
        if not item.is_file():
            result["missing"].append(name)
            continue
        if item.suffix.lower() == ".svg":
            try:
                ElementTree.parse(item)
            except ElementTree.ParseError:
                result["invalid"].append(name)
            continue
        try:
            with Image.open(item) as image:
                image.load()
                w, h = image.size
                if min(w, h) < 90:
                    result["low_resolution"].append(name)
                gray = image.convert("L")
                if max(gray.getpixel(xy) for xy in ((0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1))) > 245:
                    bounds = ImageChops.invert(gray).point(lambda pixel: 255 if pixel > 35 else 0).getbbox()
                    if bounds and ((bounds[2] - bounds[0]) * (bounds[3] - bounds[1])) / (w * h) < .55:
                        result["wide_margins"].append(name)
        except OSError:
            result["invalid"].append(name)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("inventory", type=Path)
    parser.add_argument("--details", type=Path)
    args = parser.parse_args()
    files = json.loads(args.inventory.read_text(encoding="utf-8"))["files"]
    result = check(Path(__file__).resolve().parent.parent, files)
    print(json.dumps({"files": len(files), **{key: len(value) for key, value in result.items()}}))
    if args.details:
        args.details.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    raise SystemExit(bool(result["missing"] or result["invalid"]))
