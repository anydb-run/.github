# /// script
# dependencies = ["fonttools[woff]==4.69.1", "uharfbuzz==0.57.0"]
# ///
import io
import json
import re
import sys
from functools import cache
from pathlib import Path

import uharfbuzz as hb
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


@cache
def fallback_map():
    root = FONT_DIR.parent / "@fontsource-variable"
    files = sorted(root.glob("noto-sans*/files/*-wght-normal.woff2"))
    fonts = {}
    for file in files:
        family = file.parent.parent.name
        subset = file.name[len(family) + 1 : -len("-wght-normal.woff2")]
        if family == "noto-sans":
            if subset not in (
                "latin",
                "latin-ext",
                "cyrillic",
                "cyrillic-ext",
                "vietnamese",
                "greek",
                "greek-ext",
            ):
                continue
        elif family != "noto-sans-" + subset:
            continue
        for code in font(file).getBestCmap():
            fonts.setdefault(code, file)
    return fonts


@cache
def shaper(file, weight):
    # HarfBuzz expects an unpacked face, with matching glyph IDs and weight.
    face = font(file)
    data = io.BytesIO()
    face.flavor = None
    face.save(data)
    hb_font = hb.Font(hb.Face(data.getvalue()))
    hb_font.scale = (UNIT, UNIT)
    hb_font.set_variations({"wght": weight})
    return hb_font


def shape(text, lang, weight, rtl):
    if lang in ("zh", "zh-TW", "ja", "ko", "en"):
        for ch in text:
            file = SUBSET[ord(ch)]
            face = font(file)
            name = face.getBestCmap()[ord(ch)]
            advance = glyph_set(file, weight)[name].width * UNIT / face["head"].unitsPerEm
            yield file, name, 0, 0, UNIT * 0.64 if ch == "，" else advance
        return

    fonts = fallback_map()
    runs = []
    for ch in text:
        # Keep spaces and joining controls in their surrounding script run.
        code = ord(ch)
        if runs and ch in " \u200c\u200d":
            file = runs[-1][0]
        else:
            file = fonts.get(code)
        if file is None:
            raise ValueError(f"{lang}: missing U+{code:04X} in {text}")
        if not runs or file != runs[-1][0]:
            runs.append((file, []))
        runs[-1][1].append(ch)
    for file, chars in reversed(runs) if rtl else runs:
        buf = hb.Buffer()
        buf.add_str("".join(chars))
        buf.language = lang
        buf.guess_segment_properties()
        hb.shape(shaper(file, weight), buf)
        for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
            if not info.codepoint:
                raise ValueError(f"{lang}: unshaped glyph in {text}")
            yield file, font(file).getGlyphName(info.codepoint), pos.x_offset, -pos.y_offset, pos.x_advance


def render_item(spec, paths, lang, rtl):
    weight = spec["weight"]
    positions = []
    cursor = 0
    bounds = BoundsPen(None)
    for file, name, dx, dy, advance in shape(spec["text"], lang, weight, rtl):
        glyphs = glyph_set(file, weight)
        scale = UNIT / font(file)["head"].unitsPerEm
        glyph = glyphs[name]
        bounds.glyphSet = glyphs
        glyph.draw(TransformPen(bounds, (scale, 0, 0, -scale, cursor + dx, dy)))
        key = (file, name, weight)
        if key not in paths:
            pen = SVGPathPen(glyphs, ntos=lambda n: str(round(n)))
            glyph.draw(TransformPen(pen, (scale, 0, 0, -scale, 0, 0)))
            paths[key] = (len(paths), pen.getCommands())
        index, path = paths[key]
        if path:
            positions.append((index, round(cursor + dx), dy))
        cursor += advance + spec["tracking"] * UNIT

    left, top, right, bottom = bounds.bounds
    center_bottom = bottom * 0.25 if spec["key"] == "cta" and lang == "en" and bottom > 0 else bottom
    return {
        "x": round((left + right) / 2),
        "y": round((top + center_bottom) / 2),
        "shape": positions[::-1] if rtl else positions,
        "width": round(right - left),
        "height": round(bottom - top),
    }


def render(job):
    paths = {}
    lines = {s["key"]: render_item(s, paths, job["lang"], job["rtl"]) for s in job["specs"]}
    return {"line": lines, "paths": list(paths.values())}


if __name__ == "__main__":
    json.dump([render(job) for job in json.load(sys.stdin)], sys.stdout)
