# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools==4.60.1", "brotli==1.1.0"]
# ///
"""Build Kurofoam Sans, the UI and display face, from pinned Instrument Sans sources.

Downloads the Google Fonts build of Instrument Sans at a fixed commit, checks each
file's SHA-256, pins the width axis at 100, keeps weights 400 to 700, renames the
family, validates Hawaiian kahako coverage and tabular figure behavior, and writes
kurofoam-sans-latin.woff2, OFL.txt, and manifest.json next to this script.

Run from the repository root:
    uv run --script font/kurofoam-sans/build-kurofoam-sans.py
"""

from __future__ import annotations

import hashlib
import io
import json
import sys
import urllib.request
from pathlib import Path

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib import instancer

HERE = Path(__file__).resolve().parent
COMMIT = "830874326c27dfb33a81dc98b5476bd05a961fe6"
BASE = f"https://raw.githubusercontent.com/google/fonts/{COMMIT}/ofl/instrumentsans/"
FONT_NAME = "InstrumentSans%5Bwdth,wght%5D.ttf"
FONT_SHA256 = "b24f1812584816958afcf22e22d08e44318c5e51651e25d2438efdde389b33b1"
OFL_NAME = "OFL.txt"
OFL_SHA256 = "9e27a72ed30eb49a08678f6a5d6ed98ec7ba5368f541637ee0683ec9134ef966"

FAMILY = "Kurofoam Sans"
POSTSCRIPT = "KurofoamSans"
WIDTH = 100
WEIGHTS = (400, 700)
LATIN = (
    "U+0020-007E,U+00A0,U+00A9,U+00AE,U+00B7,U+00C0-00FF,"
    "U+0100-0101,U+0112-0113,U+012A-012B,U+014C-014D,U+016A-016B,"
    "U+0131,U+0152-0153,U+02BB-02BC,U+2013-2014,U+2018-2019,U+201C-201D,"
    "U+2022,U+2026,U+20AC,U+2122,U+2190-2193,U+2212,U+FEFF,U+FFFD"
)
FEATURES = ["kern", "liga", "calt", "ccmp", "locl", "tnum", "lnum", "ss05", "ss07", "ss10", "ss11"]
KAHAKO = [0x0100, 0x0101, 0x0112, 0x0113, 0x012A, 0x012B, 0x014C, 0x014D, 0x016A, 0x016B]
DIGITS = ["zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"]
NARROW_PUNCT = {"comma", "period", "colon"}


def fetch(name: str, expected: str) -> bytes:
    with urllib.request.urlopen(BASE + name, timeout=60) as response:  # noqa: S310 (pinned https URL)
        data = response.read()
    digest = hashlib.sha256(data).hexdigest()
    if digest != expected:
        sys.exit(f"{name}: SHA-256 {digest} does not match pinned {expected}")
    return data


def rename(font: TTFont) -> None:
    names = {
        1: FAMILY,
        2: "Regular",
        3: f"{POSTSCRIPT}-Regular;{COMMIT[:7]}",
        4: FAMILY,
        6: f"{POSTSCRIPT}-Regular",
        16: FAMILY,
        17: "Regular",
    }
    table = font["name"]
    for name_id in (16, 17, 21, 22, 25):
        table.removeNames(nameID=name_id)
    for name_id, value in names.items():
        table.setName(value, name_id, 3, 1, 0x409)
        table.setName(value, name_id, 1, 0, 0)
    table.setName(
        f"Subset of Instrument Sans (Google Fonts {COMMIT[:7]}), wdth {WIDTH}, weights {WEIGHTS[0]} to {WEIGHTS[1]}.",
        10, 3, 1, 0x409,
    )


def verify_tnum(font: TTFont) -> None:
    if "GSUB" not in font:
        sys.exit("Kurofoam Sans missing GSUB table for tnum verification")
    gsub = font["GSUB"].table
    if not gsub.FeatureList:
        sys.exit("Kurofoam Sans GSUB has no FeatureList")
    mapping: dict[str, str] = {}
    for rec in gsub.FeatureList.FeatureRecord:
        if rec.FeatureTag != "tnum":
            continue
        for li in rec.Feature.LookupListIndex:
            lk = gsub.LookupList.Lookup[li]
            for st in lk.SubTable:
                if hasattr(st, "mapping"):
                    mapping.update(st.mapping)
    for digit in DIGITS:
        target = mapping.get(digit)
        if not target or not target.endswith(".tf"):
            sys.exit(f"tnum missing tabular glyph mapping for {digit}: got {target!r}")
    bad_punct = sorted(p for p in NARROW_PUNCT if p in mapping)
    if bad_punct:
        sys.exit(f"tnum must not widen punctuation glyphs: {bad_punct}")
    zero_tf = mapping["zero"]
    glyf = font["glyf"][zero_tf]
    if glyf.numberOfContours > 2:
        sys.exit(f"{zero_tf} has {glyf.numberOfContours} contours (expected <= 2 for unslashed zero)")


def build(data: bytes, out: Path) -> dict:
    font = instancer.instantiateVariableFont(
        TTFont(io.BytesIO(data), recalcTimestamp=False),
        {"wdth": WIDTH, "wght": WEIGHTS},
    )
    buffer = io.BytesIO()
    font.save(buffer)
    font = TTFont(io.BytesIO(buffer.getvalue()), recalcTimestamp=False)
    rename(font)
    # Give the spacing letters their own glyphs to avoid quotation-mark
    # kerning in words such as ʻĀina. Keep outline and advance variations.
    font.ensureDecompiled()
    for code, origin in [(0x02BB, "quoteleft"), (0x02BC, "quoteright")]:
        glyph = f"uni{code:04X}"
        font["glyf"][glyph] = font["glyf"][origin]
        font["hmtx"][glyph] = font["hmtx"][origin]
        font["gvar"].variations[glyph] = font["gvar"].variations[origin]
        widths = font["HVAR"].table.AdvWidthMap.mapping
        widths[glyph] = widths[origin]
        for table in font["cmap"].tables:
            if table.isUnicode():
                table.cmap[code] = glyph
    font.setGlyphOrder(font["glyf"].glyphOrder)
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = FEATURES
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    options.hinting = False
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=subset.parse_unicodes(LATIN))
    subsetter.subset(font)
    cmap = font.getBestCmap()
    missing = [f"U+{code:04X}" for code in [*KAHAKO, 0x02BB, 0x02BC] if code not in cmap]
    if missing:
        sys.exit(f"{out.name}: missing required codepoints {missing}")
    if cmap[0x02BB] == cmap[0x02BC] or any(cmap[c] == cmap[q] or font["hmtx"][cmap[c]][0] <= 0
            for c, q in [(0x02BB, 0x2018), (0x02BC, 0x2019)]):
        sys.exit("Expected a distinct spacing okina")
    retained = {r.FeatureTag for r in font["GSUB"].table.FeatureList.FeatureRecord}
    if any(tag.startswith("ss") and tag not in retained for tag in FEATURES):
        sys.exit("Display alternates lost in subsetting")
    verify_tnum(font)
    font.flavor = "woff2"
    font.save(out)
    payload = out.read_bytes()
    os2, head = font["OS/2"], font["head"]
    return {
        "file": out.name,
        "style": "roman",
        "unicodeRange": LATIN.replace(",", ", "),
        "codepointCount": len(cmap),
        "sizeBytes": len(payload),
        "sha256": hashlib.sha256(payload).hexdigest(),
        "unitsPerEm": head.unitsPerEm,
        "ascender": os2.sTypoAscender,
        "descender": os2.sTypoDescender,
        "lineGap": os2.sTypoLineGap,
        "xHeight": os2.sxHeight,
        "capHeight": os2.sCapHeight,
    }


def main() -> None:
    ofl_bytes = fetch(OFL_NAME, OFL_SHA256)
    if "SIL OPEN FONT LICENSE Version 1.1" not in ofl_bytes.decode("utf-8"):
        sys.exit("Fetched OFL.txt missing SIL Open Font License Version 1.1 header")
    (HERE / "OFL.txt").write_bytes(ofl_bytes)

    font_bytes = fetch(FONT_NAME, FONT_SHA256)
    entry = build(font_bytes, HERE / "kurofoam-sans-latin.woff2")
    manifest = {
        "family": FAMILY,
        "source": "Instrument Sans (Google Fonts build)",
        "sourceCommit": COMMIT,
        "sourceSha256": {"roman": FONT_SHA256, "ofl": OFL_SHA256},
        "license": "SIL Open Font License 1.1",
        "width": WIDTH,
        "weights": list(WEIGHTS),
        "layoutFeatures": FEATURES,
        "files": [entry],
    }
    (HERE / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    print(f"{entry['file']}: {entry['sizeBytes']} bytes, {entry['codepointCount']} codepoints")


if __name__ == "__main__":
    main()
