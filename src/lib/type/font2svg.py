#!/usr/bin/env python3
# /// script
# dependencies = ["fonttools[woff]==4.69.1"]
# ///
import json
import re
import sys
from functools import cache
from pathlib import Path

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

FONT_DIR = Path(__file__).resolve().parents[3] / "node_modules" / "18s"
UNIT = 1000


def subset_map():
    # The site uses family t. Only open the WOFF2 shards needed by this slide.
    css = (FONT_DIR / "t.css").read_text(encoding="utf-8")
    out = {}
    for file, ranges in re.findall(r"url\(([^)]+)\)[^}]+unicode-range:([^}]+)", css):
        for span in ranges.split(","):
            first, _, last = span.removeprefix("U+").partition("-")
            lo = int(first.replace("?", "0"), 16)
            hi = int((last or first).replace("?", "F"), 16)
            out.update(dict.fromkeys(range(lo, hi + 1), file))
    return out


SUBSET = subset_map()


@cache
def font(file):
    return TTFont(FONT_DIR / file)


@cache
def glyph_set(file, weight):
    return font(file).getGlyphSet(location={"wght": weight})


def render_item(spec, paths):
    size = spec["size"]
    shape = []
    cursor = 0
    bounds = BoundsPen(None)
    for ch in spec["text"]:
        file = SUBSET[ord(ch)]
        face = font(file)
        scale = UNIT / face["head"].unitsPerEm
        glyphs = glyph_set(file, spec["weight"])
        glyph = glyphs[face.getBestCmap()[ord(ch)]]
        bounds.glyphSet = glyphs
        glyph.draw(TransformPen(bounds, (scale, 0, 0, -scale, cursor, 0)))
        key = (ch, spec["weight"])
        if key not in paths:
            pen = SVGPathPen(glyphs, ntos=lambda n: str(round(n)))
            glyph.draw(TransformPen(pen, (scale, 0, 0, -scale, 0, 0)))
            paths[key] = (len(paths), pen.getCommands())
        index, path = paths[key]
        if path:
            shape.append((index, round(cursor)))
        advance = glyph.width * scale if ch != "，" else UNIT * .64
        cursor += advance + spec["tracking"] * UNIT

    left, top, right, bottom = bounds.bounds
    # In a Latin button, let the descender hang below the main letter body.
    # Keep a quarter of its depth in the visual bounds for optical balance.
    center_bottom = bottom * 0.25 if spec.get("latinButton") and bottom > 0 else bottom
    return {
        "x": round((left + right) / 2),
        "y": round((top + center_bottom) / 2),
        "scale": size / UNIT,
        "shape": shape,
        "width": round((right - left) * size / UNIT, 2),
        "height": round((bottom - top) * size / UNIT, 2),
    }


if __name__ == "__main__":
    paths = {}
    line = {s["key"]: render_item(s, paths) for s in json.load(sys.stdin)}
    json.dump({"line": line, "paths": list(paths.values())}, sys.stdout)
