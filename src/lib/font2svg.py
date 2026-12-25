#!/usr/bin/env python3
import glob
import json
import os
import re
import sys

from fontTools.pens.boundsPen import BoundsPen
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTCollection, TTFont
from fontTools.varLib.instancer import instantiateVariableFont

SF_ROUNDED_PATH = "/System/Library/Fonts/SFNSRounded.ttf"
PINGFANG_KNOWN = (
    "/System/Library/AssetsV2/com_apple_MobileAsset_Font8/"
    "86ba2c91f017a3749571a82f2c6d890ac7ffb2fb.asset/AssetData/PingFang.ttc"
)
HIRAGINO_FALLBACK = "/System/Library/Fonts/Hiragino Sans GB.ttc"

_NUM_RE = re.compile(r"-?\d+\.\d+")
_SF_CACHE = {}
_ZH_CACHE = {}


def fmt_num(match):
    val = round(float(match.group(0)), 2)
    if val == 0:
        return "0"
    s = f"{val:.2f}".rstrip("0").rstrip(".")
    return "0" if s == "-0" else s


def find_pingfang():
    if os.path.exists(PINGFANG_KNOWN):
        return PINGFANG_KNOWN
    hits = glob.glob("/System/Library/AssetsV2/**/PingFang.ttc", recursive=True)
    if hits:
        return sorted(hits)[0]
    if os.path.exists(HIRAGINO_FALLBACK):
        return HIRAGINO_FALLBACK
    raise FileNotFoundError("No PingFang or Hiragino Sans GB font found")


def get_en_font(weight):
    w = int(round(weight))
    if w not in _SF_CACHE:
        base = TTFont(SF_ROUNDED_PATH)
        _SF_CACHE[w] = instantiateVariableFont(base, {"wght": float(w)})
    return _SF_CACHE[w]


def get_zh_font(weight):
    tier = "semibold" if weight >= 600 else "medium"
    if tier in _ZH_CACHE:
        return _ZH_CACHE[tier]
    path = find_pingfang()
    ttc = TTCollection(path)
    target = "PingFang SC Semibold" if tier == "semibold" else "PingFang SC Medium"
    chosen = None
    for f in ttc.fonts:
        name = str(f["name"].getDebugName(4) or "")
        if name == target:
            chosen = f
            break
    if chosen is None:
        for f in ttc.fonts:
            name = str(f["name"].getDebugName(4) or "")
            if "SC" in name and ("Semibold" in name if tier == "semibold" else "Medium" in name):
                chosen = f
                break
    if chosen is None:
        # Hiragino Sans GB fallback (W6 for semibold, W3 for medium)
        chosen = ttc.fonts[1] if tier == "semibold" and len(ttc.fonts) > 1 else ttc.fonts[0]
    _ZH_CACHE[tier] = chosen
    return chosen


def resolve_glyph(ch, primary, secondary):
    cp = ord(ch)
    cmap_p = primary.getBestCmap() or {}
    if cp in cmap_p:
        return primary, cmap_p[cp]
    cmap_s = secondary.getBestCmap() or {}
    if cp in cmap_s:
        return secondary, cmap_s[cp]
    return None, None


def render_item(spec):
    text = spec["text"]
    lang = spec.get("lang", "en")
    size = float(spec.get("size", 21))
    weight = float(spec.get("weight", 600))
    tracking = float(spec.get("tracking", 0.02))

    en_font = get_en_font(weight)
    zh_font = get_zh_font(weight)
    primary, secondary = (zh_font, en_font) if lang == "zh" else (en_font, zh_font)

    placements = []
    cursor_x = 0.0
    track_px = tracking * size
    chars = list(text)

    for idx, ch in enumerate(chars):
        font, gname = resolve_glyph(ch, primary, secondary)
        if font is None:
            continue
        upm = float(font["head"].unitsPerEm)
        scale = size / upm
        adv = float(font["hmtx"][gname][0]) * scale
        placements.append((font, gname, scale, cursor_x))
        cursor_x += adv
        if idx < len(chars) - 1:
            cursor_x += track_px

    if not placements:
        return {"d": "", "width": 0, "height": 0}

    bounds = BoundsPen(None)
    for font, gname, scale, x in placements:
        gs = font.getGlyphSet()
        bounds.glyphSet = gs
        tp = TransformPen(bounds, (scale, 0, 0, -scale, x, 0))
        gs[gname].draw(tp)

    if bounds.bounds is None:
        return {"d": "", "width": 0, "height": 0}

    xmin, ymin, xmax, ymax = bounds.bounds
    cx = (xmin + xmax) / 2.0
    cy = (ymin + ymax) / 2.0

    svg_pen = SVGPathPen(None)
    for font, gname, scale, x in placements:
        gs = font.getGlyphSet()
        svg_pen._glyphSet = gs
        tp = TransformPen(svg_pen, (scale, 0, 0, -scale, x - cx, -cy))
        gs[gname].draw(tp)

    d = _NUM_RE.sub(fmt_num, svg_pen.getCommands())
    return {
        "d": d,
        "width": round(xmax - xmin, 2),
        "height": round(ymax - ymin, 2),
    }


def main():
    specs = json.loads(sys.stdin.read() or "[]")
    out = {}
    for spec in specs:
        out[spec["key"]] = render_item(spec)
    sys.stdout.write(json.dumps(out, ensure_ascii=False))


if __name__ == "__main__":
    main()
