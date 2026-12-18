#!/usr/bin/env python3
# Writes the compare table into index.html, between its two markers. Run it after a change
# here. Every row names where the other players' cells come from; a cell nothing settles
# keeps its row out of the table.
import html
from pathlib import Path

Y, N = True, False
LINK = "with HyperLink"         # no player does it alone, the box on its LINK network does
COLS = [("stock", "CDJ-2000NXS", "stock"), ("ours", "CDJ-2000NXS", "with Infinity"), ("nxs2", "CDJ-2000NXS2", "2016"),
        ("3000", "CDJ-3000", "2020"), ("3000x", "CDJ-3000X", "2025")]

MANUALS = "https://downloads.support.alphatheta.com/manuals/dj-players/"
NXS = MANUALS + "CDJ-2000NXS/CDJ-2000NXS_DRI1052_manual.pdf"
NXS2 = MANUALS + "CDJ-2000NXS2/CDJ-2000NXS2_DRI1290A_manual.pdf"
C3000 = MANUALS + "CDJ-3000/CDJ-3000_DRI1586A_manual.pdf"
C3000X = MANUALS + "CDJ-3000X/CDJ-3000X_DRI1956B_manual.pdf"
NXS2_HISTORY = "CDJ-2000NXS2 firmware change history, ver 1.87"
C3000_HISTORY = "CDJ-3000 firmware change history, ver 3.64"
C3000_NEWS = "https://www.pioneerdj.com/en/news/2020/cdj-3000-professional-dj-multi-player/"
WAVE_FAQ = "https://rekordbox.com/en/support/faq/v7/#faq-q700013"
EXPORT = "https://cdn.rekordbox.com/files/20260317132052/OneLibrary-Compatible-USB-Device-Export-.pdf"

# label, stock, Infinity, NXS2, 3000, 3000X, sources. A "no" with (absent) behind its source is
# a feature neither the manual nor the full change history has.
ROWS = [
    "Files",
    ("FLAC", N, Y, Y, Y, Y, [NXS, NXS2, C3000, C3000X]),
    ("Apple Lossless", N, N, Y, Y, Y, [NXS, NXS2, C3000, C3000X]),
    ("88.2 and 96 kHz files", N, N, Y, Y, Y, [NXS, NXS2, C3000, C3000X]),
    "USB and SD",
    ("exFAT", N, Y, N, Y, Y, [NXS, NXS2, EXPORT, C3000X]),
    "Performance",
    ("Hot cues", "3", "8", "8", "8", "8", [NXS, NXS2, C3000, C3000X]),
    ("Hot cue colours", N, Y, Y, Y, Y, [NXS + " (absent)", NXS2, C3000, C3000X]),
    ("Beat jump", N, "1 to 16 beats", "1 to 16 beats", "1/2 to 64 beats", "1/2 to 64 beats",
     [NXS + " (absent)", NXS2, NXS2_HISTORY + " (1.70)", C3000, C3000X]),
    ("Key sync and key shift", N, N, N, Y, Y, [NXS + " (absent)", NXS2 + " (absent)", NXS2_HISTORY + " (absent)", C3000, C3000X]),
    "Display",
    ("Waveform colours", "BLUE", "BLUE, RGB, 3BAND", "BLUE, RGB", "BLUE, RGB, 3BAND", "BLUE, RGB, 3BAND", [WAVE_FAQ, C3000, C3000X]),
    ("Phrases on the waveform", N, Y, N, N, Y,
     [NXS2 + " (absent)", NXS2_HISTORY + " (absent)", C3000 + " (absent)", C3000_HISTORY + " (absent)", C3000X]),
    ("Master waveform stacked on yours", N, Y, N, Y, Y, [NXS2 + " (absent)", NXS2_HISTORY + " (absent)", C3000_NEWS, C3000_HISTORY]),
    ("Stems", N, Y, N, N, N, [NXS2 + " (absent)", C3000 + " (absent)", C3000X + " (absent)"]),
    "Sources",
    ("Cloud music with waveforms", LINK, LINK, LINK, Y, Y, [NXS2_HISTORY + " (absent)", C3000_HISTORY + " (CloudDirectPlay)", C3000X]),
    ("Bluetooth from your phone", LINK, LINK, LINK, LINK, LINK, [NXS2 + " (absent)", C3000 + " (absent)", C3000X + " (absent)"]),
]


def cell(value, col):
    cls = ["ours"] if col == "ours" else []
    attr = "" if col in ("stock", "ours") else ' data-c="%s"' % col
    if value is Y or value is N:
        cls.append("yes" if value else "no")
        return '<td class="%s"%s><span>%s</span></td>' % (" ".join(cls), attr, "Yes" if value else "No")
    if value == LINK:
        cls.append("link")
    return "<td%s%s>%s</td>" % (' class="%s"' % " ".join(cls) if cls else "", attr, html.escape(value))


def head(col, name, note):
    attr = ' class="ours"' if col == "ours" else "" if col == "stock" else ' data-c="%s"' % col
    return '<th scope="col"%s><i>CDJ-</i>%s<small>%s</small></th>' % (attr, name[4:], note)


out = ['      <table data-show="3000x">',
       '        <colgroup><col class="what"><col><col class="ours">%s</colgroup>' % "".join('<col data-c="%s">' % c[0] for c in COLS[2:]),
       "        <thead><tr><td></td>%s</tr></thead>" % "".join(head(*c) for c in COLS),
       "        <tbody>"]
for row in ROWS:
    if isinstance(row, str):
        blanks = "".join("<td></td>" if c[0] in ("stock", "ours") else '<td data-c="%s"></td>' % c[0] for c in COLS)
        out.append('          <tr class="group"><th scope="rowgroup"><span class="label">%s</span></th>%s</tr>' % (row, blanks))
    else:
        cells = "".join(cell(value, col[0]) for value, col in zip(row[1:], COLS))
        out.append('          <tr><th scope="row">%s</th>%s</tr>' % (html.escape(row[0]), cells))
out += ["        </tbody>", "      </table>"]

page = Path(__file__).resolve().parent.parent / "index.html"
text = page.read_text()
start, end = "<!-- compare -->\n", "      <!-- /compare -->"
at, to = text.index(start) + len(start), text.index(end)
page.write_text(text[:at] + "\n".join(out) + "\n" + text[to:])
