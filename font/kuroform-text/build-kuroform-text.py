# /// script
# requires-python = ">=3.11"
# dependencies = ["fonttools==4.60.1", "brotli==1.1.0"]
# ///
"""Build Kuroform Text, the prose face, from pinned Source Serif 4 sources.

Downloads the Google Fonts build of Source Serif 4 at a fixed commit, checks each
file's SHA-256, pins the optical-size axis, keeps weights 400 to 700, renames the
family, and writes subset WOFF2 files plus manifest.json next to this script.

Run from the repository root:
    uv run --script font/kuroform-text/build-kuroform-text.py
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
COMMIT = "b1748ccf964b7a3507317005b54e34c421cd2337"
BASE = f"https://raw.githubusercontent.com/google/fonts/{COMMIT}/ofl/sourceserif4/"
SOURCES = {
    "roman": (
        "SourceSerif4%5Bopsz,wght%5D.ttf",
        "97b2d4da6e3cb494b5a1e66ae176914d852ccabef49e0c02c0df25f3e39aca0b",
    ),
    "italic": (
        "SourceSerif4-Italic%5Bopsz,wght%5D.ttf",
        "15fbc7e4679489a501998c3669272637a6646388ef7e4bd77eebb5bf967a1f42",
    ),
}
FAMILY = "Kuroform Text"
POSTSCRIPT = "KuroformText"
OPSZ = 16
WEIGHTS = (400, 700)
# Latin-1, the Hawaiian okina and vowels with a kahako, and common punctuation.
LATIN = (
    "U+0000-00FF,U+0100-0101,U+0112-0113,U+012A-012B,U+014C-014D,U+016A-016B,"
    "U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,"
    "U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
)
LATIN_EXT = (
    "U+0102-0111,U+0114-0129,U+012C-014B,U+014E-0169,U+016C-024F,U+0259,"
    "U+1E00-1EFF,U+20A0-20AB,U+20AD-20C0,U+2113,U+2C60-2C7F,U+A720-A7FF"
)
FEATURES = ["kern", "liga", "calt", "ccmp", "locl", "mark", "mkmk", "case", "tnum", "lnum", "pnum", "onum"]
HAWAIIAN = [0x02BB, 0x0100, 0x0101, 0x0112, 0x0113, 0x012A, 0x012B, 0x014C, 0x014D, 0x016A, 0x016B]


def fetch(name: str, expected: str) -> bytes:
    with urllib.request.urlopen(BASE + name, timeout=60) as response:  # noqa: S310 (pinned https URL)
        data = response.read()
    digest = hashlib.sha256(data).hexdigest()
    if digest != expected:
        sys.exit(f"{name}: SHA-256 {digest} does not match pinned {expected}")
    return data


def rename(font: TTFont, style: str) -> None:
    subfamily = "Italic" if style == "italic" else "Regular"
    names = {
        1: FAMILY,
        2: subfamily,
        3: f"{POSTSCRIPT}-{subfamily};{COMMIT[:7]}",
        4: f"{FAMILY} {subfamily}" if style == "italic" else FAMILY,
        6: f"{POSTSCRIPT}-{subfamily}",
        16: FAMILY,
        17: subfamily,
    }
    table = font["name"]
    for name_id in (16, 17, 21, 22, 25):
        table.removeNames(nameID=name_id)
    for name_id, value in names.items():
        table.setName(value, name_id, 3, 1, 0x409)
        table.setName(value, name_id, 1, 0, 0)
    table.setName(
        f"Subset of Source Serif 4 (Google Fonts {COMMIT[:7]}), opsz {OPSZ}, weights {WEIGHTS[0]} to {WEIGHTS[1]}.",
        10, 3, 1, 0x409,
    )


def build(style: str, data: bytes, ranges: str, out: Path) -> dict:
    font = instancer.instantiateVariableFont(TTFont(io.BytesIO(data), recalcTimestamp=False), {"opsz": OPSZ, "wght": WEIGHTS})
    buffer = io.BytesIO()
    font.save(buffer)
    font = TTFont(io.BytesIO(buffer.getvalue()), recalcTimestamp=False)
    rename(font, style)
    options = subset.Options()
    options.flavor = "woff2"
    options.layout_features = FEATURES
    options.name_IDs = ["*"]
    options.name_languages = ["*"]
    options.notdef_outline = True
    options.hinting = False
    subsetter = subset.Subsetter(options)
    subsetter.populate(unicodes=subset.parse_unicodes(ranges))
    subsetter.subset(font)
    cmap = font.getBestCmap()
    if ranges == LATIN:
        missing = [f"U+{code:04X}" for code in HAWAIIAN if code not in cmap]
        if missing:
            sys.exit(f"{out.name}: missing Hawaiian codepoints {missing}")
        if font["hmtx"][cmap[0x02BB]][0] <= 0:
            sys.exit(f"{out.name}: okina (U+02BB) has no advance width")
    font.flavor = "woff2"
    font.save(out)
    payload = out.read_bytes()
    os2, head = font["OS/2"], font["head"]
    return {
        "file": out.name,
        "style": style,
        "unicodeRange": ranges.replace(",", ", "),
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
    files = []
    for style, (name, digest) in SOURCES.items():
        data = fetch(name, digest)
        prefix = "kuroform-text-italic" if style == "italic" else "kuroform-text"
        files.append(build(style, data, LATIN, HERE / f"{prefix}-latin.woff2"))
        # Italic Latin Extended is left out to keep the npm package under its 200 KB budget;
        # browsers slant the roman latin-ext glyphs for those rare letters.
        if style == "roman":
            files.append(build(style, data, LATIN_EXT, HERE / f"{prefix}-latin-ext.woff2"))
    manifest = {
        "family": FAMILY,
        "source": "Source Serif 4 4.004 (Google Fonts build)",
        "sourceCommit": COMMIT,
        "sourceSha256": {style: digest for style, (_name, digest) in SOURCES.items()},
        "license": "SIL Open Font License 1.1",
        "opticalSize": OPSZ,
        "weights": list(WEIGHTS),
        "layoutFeatures": FEATURES,
        "files": files,
    }
    (HERE / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")
    for entry in files:
        print(f"{entry['file']}: {entry['sizeBytes']} bytes, {entry['codepointCount']} codepoints")


if __name__ == "__main__":
    main()
