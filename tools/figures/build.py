"""The sheets here were drawn by Codex in Victor's style. This lines up the frames of each figure and writes
public/ui/me/*.svg (frames side by side) and src/figures.ts: python3 tools/figures/build.py
Needs opencv-python, numpy and potracer."""
import json
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np
import potrace

HERE = Path(__file__).parent
ROOT = HERE.parents[1]
UP, PAD = 3, 300
SMALL = 0.12  # frames are matched at this size


def path(bitmap, at):
    d = ""
    for curve in potrace.Bitmap(bitmap == 0).trace(turdsize=60, alphamax=1.1, opttolerance=1.0):
        d += "M" + at(curve.start_point)
        for s in curve.segments:
            d += f"L{at(s.c)}L{at(s.end_point)}" if s.is_corner else f"C{at(s.c1)} {at(s.c2)} {at(s.end_point)}"
        d += "Z"
    return d


def cells(sheet, cols, rows, top=0.0, bottom=1.0):
    """The ink of each drawing on a sheet, on an equal canvas with room around it."""
    grey = cv2.imread(str(HERE / f"{sheet}.png"), cv2.IMREAD_GRAYSCALE)
    grey = grey[int(top * grey.shape[0]):int(bottom * grey.shape[0])]
    grey = cv2.resize(grey, None, fx=UP, fy=UP, interpolation=cv2.INTER_CUBIC)
    height, width = grey.shape
    n, label, stats, middle = cv2.connectedComponentsWithStats((grey < 150).astype(np.uint8), connectivity=8)
    cell = np.minimum(middle[:, 1] * rows // height, rows - 1) * cols + np.minimum(middle[:, 0] * cols // width, cols - 1)
    cell[stats[:, 4] < 40] = -1
    cell[0] = -1
    where = cv2.copyMakeBorder(cell[label].astype(np.int16), PAD, PAD, PAD, PAD, cv2.BORDER_CONSTANT, value=-1)
    high, wide = height // rows, width // cols
    return [(where[r * high:(r + 1) * high + 2 * PAD, c * wide:(c + 1) * wide + 2 * PAD] == r * cols + c).astype(np.uint8) for r in range(rows) for c in range(cols)]


def filled(ink):
    """The figure with everything inside its outline."""
    f = cv2.morphologyEx(ink, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (25, 25)))
    f = cv2.copyMakeBorder(f, 2, 2, 2, 2, cv2.BORDER_CONSTANT)
    cv2.floodFill(f, np.zeros((f.shape[0] + 2, f.shape[1] + 2), np.uint8), (0, 0), 2)
    return (f != 2).astype(np.uint8)[2:-2, 2:-2]


def lined_up(a, b):
    """b scaled and moved so that whatever did not change lies on top of a."""
    small = lambda k: cv2.GaussianBlur(cv2.resize(k * 255, None, fx=SMALL, fy=SMALL, interpolation=cv2.INTER_AREA).astype(np.float32), (0, 0), 2)
    x, y, w, h = cv2.boundingRect(b)
    piece, target, best = b[y:y + h, x:x + w], small(a), (-1,)
    for scale in np.arange(0.92, 1.081, 0.02):
        mark = small(cv2.resize(piece, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA))
        _, score, _, spot = cv2.minMaxLoc(cv2.matchTemplate(target, mark, cv2.TM_CCORR))
        score /= np.linalg.norm(mark) * np.linalg.norm(target)  # 1 is the same picture
        if score > best[0]:
            best = (score, scale, spot)
    score, scale, (left, top) = best
    piece = cv2.resize(piece, None, fx=scale, fy=scale, interpolation=cv2.INTER_AREA)
    left, top = round(left / SMALL), round(top / SMALL)
    # The small match is a few pixels off: finish on the full picture.
    near = lambda dx, dy: int((a[top + dy:top + dy + piece.shape[0], left + dx:left + dx + piece.shape[1]] & piece).sum())
    dx, dy = max(((dx, dy) for dx in range(-9, 10, 3) for dy in range(-9, 10, 3)), key=lambda d: near(*d))
    out = np.zeros_like(a)
    out[top + dy:top + dy + piece.shape[0], left + dx:left + dx + piece.shape[1]] = piece
    return out, score


figures = {}
jobs = []  # tracing is slow, so it all runs at the end, side by side


def save(name, frames):
    x, y, w, h = cv2.boundingRect(np.maximum.reduce(frames))
    x, w = x - 6, w + 12
    _, top, _, tall = cv2.boundingRect(frames[0])
    h = top + tall - y  # he stands where the first frame stands; anything lower is cut
    crop = lambda k: k[y:y + h, x:x + w].copy()
    jobs.append((name, [(crop(filled(ink)), crop(ink)) for ink in frames]))
    figures[name] = {"width": round(w / h, 4), "tall": round(h / tall, 4), "frames": len(frames)}


def write(name, frames):
    h, w = frames[0][0].shape
    body = ""
    for i, (white, ink) in enumerate(frames):
        at = lambda p: f"{p.x + i * w:.0f} {p.y:.0f}"
        body += f'<g><path fill="#fff" d="{path(white, at)}"/><path fill="#15181a" d="{path(ink, at)}"/></g>'
    (ROOT / f"public/ui/me/{name}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w * len(frames)} {h}">{body}</svg>')


def pairs(first, second, names, mirrored=()):
    for name, a, b in zip(names, cells(first, 3, 2), cells(second, 3, 2)):
        b, score = lined_up(a, b[:, ::-1].copy() if name in mirrored else b)
        print(f"{name}: frames match {score:.2f}")
        save(name, [a, b])


def part(sheet, box, wipe=(), scale=1.0, origin=(0, 0)):
    """One piece of a sheet as two paths, the white shape and the ink. box and wipe: x, y, x, y in sheet pixels."""
    grey = cv2.imread(str(HERE / f"{sheet}.png"), cv2.IMREAD_GRAYSCALE)
    for x0, y0, x1, y1 in wipe:
        grey[y0:y1, x0:x1] = 255
    x0, y0, x1, y1 = box
    grey = cv2.copyMakeBorder(grey[y0:y1, x0:x1], 20, 20, 20, 20, cv2.BORDER_CONSTANT, value=255)
    ink = (cv2.resize(grey, None, fx=UP, fy=UP, interpolation=cv2.INTER_CUBIC) < 150).astype(np.uint8)
    at = lambda p: f"{((p.x / UP) - 20 + x0 - origin[0]) * scale:.1f} {((p.y / UP) - 20 + y0 - origin[1]) * scale:.1f}"
    return [path(filled(ink), at), path(ink, at)]


pairs("works-1", "works-2", ["cypherlab", "mediconcen", "vote", "3ccash", "temple", "xiyou"])
pairs("life-1", "life-2", ["betcorgi", "sit", "stamp", "robots", "gym", "bye"], mirrored=("bye",))
for name, ink in zip(["flask", "crt", "walk", "sleep"], cells("things", 4, 1, 0, 500 / 1024)):
    save(name, [ink])
for name, ink in zip(["mug", "plane", "bulb", "plant", "paper", "bubble", "arrow", "bug"], cells("things", 4, 2, 500 / 1024)):
    if name in ("mug", "plane", "plant", "bug"):
        save(name, [ink])
# army.png also holds an armoured carrier (second) and him standing in uniform (third).
save("tank", [cells("army", 2, 2)[0]])
with Pool(6) as pool:
    pool.starmap(write, jobs)
(ROOT / "src/figures.ts").write_text(
    "// Generated by tools/figures/build.py. width: one frame, over its height. tall: that height, over the first frame's.\n"
    f"export const figures: Record<string, {{ width: number; tall: number; frames: number }}> = {json.dumps(figures, indent=2)};\n"
)

# Parts for the jointed figure in src/buddy.ts, 213 units tall, feet at 0. His head comes without glasses and mouth: those move.
parts = {
    "head": part("haul", (150, 38, 352, 220), [(191, 140, 323, 173), (244, 186, 270, 202)], 0.48, (257.9, 487.5)),
    "side": part("things", (878, 36, 1053, 201), [(1042, 150, 1060, 201), (988, 197, 1053, 201)], 0.528, (968, 443.3)),  # looking right, glasses on
    "helmet": part("army", (890, 610, 1306, 950), scale=0.29, origin=(1097, 760)),
    "corgi": part("life-1", (283, 207, 497, 424), scale=0.4, origin=(390, 420)),
}
(ROOT / "src/buddy-art.ts").write_text(
    "// Generated by tools/figures/build.py. [the white shape, the ink]\n"
    f"export const art = {json.dumps(parts, indent=2)} as Record<{' | '.join(json.dumps(k) for k in parts)}, [string, string]>;\n"
)
