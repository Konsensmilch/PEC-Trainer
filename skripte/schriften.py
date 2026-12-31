# SPDX-FileCopyrightText: 2026 Alexander Fischer, Malik Dereli, Ali Khan
# SPDX-License-Identifier: MIT
"""Baut aus Manrope (OFL) die Schrift für den Bildschirm und drei feste Schnitte für den PDF-Export.

Nur nötig, wenn weitere Zeichen in die App sollen: ZEICHEN ergänzen, dann
    pip install fonttools brotli
    python3 skripte/schriften.py
    npm run build

Das Geviert wird vergrößert, damit Laufweite und Mittellänge der früheren App-Schrift entsprechen. So brechen
Folien aus älteren Fällen gleich um. GEVIERT deshalb nicht ändern.
"""
import base64
import io
import json
import pathlib
import zlib

from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

ORDNER = pathlib.Path(__file__).resolve().parent.parent / "assets" / "fonts"
GEVIERT = 2193
ZEICHEN = [
    *range(0x20, 0x7F), *range(0xA0, 0x180), 0x1E9E,  # Latein mit Sonderzeichen europäischer Sprachen
    0x2BC, 0x2C6, 0x2C7, *range(0x2D8, 0x2DE),
    *range(0x370, 0x400),  # Griechisch
    *range(0x2000, 0x20A0), 0x20AC,  # Satzzeichen, hoch- und tiefgestellte Ziffern, Euro
    0x2103, 0x2109, 0x2116, 0x2122, 0x2126, 0x212B, *range(0x2150, 0x215F), *range(0x2190, 0x219A),
    0x2202, 0x2206, 0x220F, 0x2211, 0x2212, 0x2215, 0x2219, 0x221A, 0x221E, 0x222B,
    0x2248, 0x2260, 0x2264, 0x2265, 0x25CF, 0x25CB, 0x25A0, 0x25B2, 0x25BC, 0x25CA, 0xFB01, 0xFB02,
]
ZIFFERN = "zero one two three four five six seven eight nine".split()


def laden():
    return TTFont(ORDNER / "manrope.ttf", recalcTimestamp=False)


def benennen(schrift, schnitt="Regular"):
    """Geänderte OFL-Schriften bekommen einen eigenen Namen. Urheber und Lizenz bleiben stehen."""
    name, ps = "PEC Sans", "PECSans-" + schnitt
    neu = {1: name, 16: name, 21: name, 2: schnitt, 17: schnitt, 22: schnitt, 3: ps, 6: ps, 4: f"{name} {schnitt}", 25: "PECSans"}
    behalten = {0, 5, 7, 8, 9, 10, 11, 12, 13, 14}
    tabelle = schrift["name"]
    for eintrag in list(tabelle.names):
        if eintrag.nameID in neu:
            eintrag.string = neu[eintrag.nameID]
        elif eintrag.nameID not in behalten and eintrag.nameID < 256:
            tabelle.names.remove(eintrag)


def verkleinern(schrift, merkmale, weitere=()):
    o = subset.Options()
    o.layout_features = merkmale
    o.name_IDs = o.name_languages = ["*"]
    o.notdef_outline = True
    o.hinting = False
    o.drop_tables += ["DSIG"] if "fvar" in schrift else ["DSIG", "STAT"]
    s = subset.Subsetter(o)
    s.populate(unicodes=[*ZEICHEN, *weitere])
    s.subset(schrift)


def bildschirm():
    s = laden()
    s["head"].unitsPerEm = GEVIERT
    verkleinern(s, ["kern", "mark", "mkmk", "ccmp", "locl", "tnum", "lnum", "case"])
    benennen(s)
    s.flavor = "woff2"
    s.save(ORDNER / "sans.woff2")
    print("sans.woff2", (ORDNER / "sans.woff2").stat().st_size)


def pdf_schnitt(gewicht, schnitt):
    s = instantiateVariableFont(laden(), {"wght": gewicht})
    s["head"].unitsPerEm = GEVIERT
    # Ziffern gibt es doppelt: normal und, auf U+E030 bis U+E039, gleich breit
    for t in s["cmap"].tables:
        for i, ziffer in enumerate(ZIFFERN):
            if t.isUnicode() and 0x30 + i in t.cmap:
                t.cmap[0xE030 + i] = ziffer + ".tf"
    verkleinern(s, [], range(0xE030, 0xE03A))
    benennen(s, schnitt)
    for t in ("GDEF", "GSUB", "GPOS", "gasp", "prep", "fpgm", "cvt "):
        if t in s:
            del s[t]
    s["post"].formatType = 3
    puffer = io.BytesIO()
    s.save(puffer)
    roh = puffer.getvalue()

    s = TTFont(io.BytesIO(roh))
    reihe = s.getGlyphOrder()
    nummer = {g: i for i, g in enumerate(reihe)}
    k = 1000 / GEVIERT
    laeufe = []  # Zeichen → Glyphe, zusammengefasst zu [erstes Zeichen, erste Glyphe, Anzahl]
    for zeichen, glyphe in sorted((c, nummer[g]) for c, g in s.getBestCmap().items()):
        letzter = laeufe[-1] if laeufe else None
        if letzter and letzter[0] + letzter[2] == zeichen and letzter[1] + letzter[2] == glyphe:
            letzter[2] += 1
        else:
            laeufe.append([zeichen, glyphe, 1])
    kopf = s["head"]
    print(gewicht, len(reihe), "Glyphen,", len(roh), "Byte")
    return {
        "n": "PECSans-" + schnitt,
        "z": base64.b64encode(zlib.compress(roh, 9)).decode(),
        "l": len(roh),
        "c": [x for lauf in laeufe for x in lauf],
        "w": [round(s["hmtx"][g][0] * k, 2) for g in reihe],
        "a": round(s["hhea"].ascent / GEVIERT, 5),
        "d": round(-s["hhea"].descent / GEVIERT, 5),
        "b": [round(x * k) for x in (kopf.xMin, kopf.yMin, kopf.xMax, kopf.yMax)],
        "cap": round(s["OS/2"].sCapHeight * k),
    }


if __name__ == "__main__":
    bildschirm()
    schnitte = {g: pdf_schnitt(g, n) for g, n in ((400, "Regular"), (600, "SemiBold"), (700, "Bold"))}
    (ORDNER / "pdf.json").write_text(json.dumps(schnitte, separators=(",", ":")))
    print("pdf.json", (ORDNER / "pdf.json").stat().st_size)
