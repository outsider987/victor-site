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


def path(bitmap, dx):
    d = ""
    at = lambda p: f"{p.x + dx:.0f} {p.y:.0f}"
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


def hair(ink):
    """x, y, width of the hair: the largest solid black piece in the upper part."""
    solid = cv2.morphologyEx(ink, cv2.MORPH_OPEN, np.ones((45, 45), np.uint8))
    n, _, stats, _ = cv2.connectedComponentsWithStats(solid)
    wide = [s for s in stats[1:] if s[4] > 20000]
    x, y, w, h, _ = min(wide, key=lambda s: s[1])
    return x, y, w


def moved(ink, dx, dy):
    return cv2.warpAffine(ink, np.float32([[1, 0, dx], [0, 1, dy]]), (ink.shape[1], ink.shape[0]), flags=cv2.INTER_NEAREST)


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


def save(name, frames, floor=None, inside=None):
    """floor: where he stands; anything lower is cut. inside: the filled shapes when they can't be read off the ink."""
    x, y, w, h = cv2.boundingRect(np.maximum.reduce(frames))
    x, w = x - 6, w + 12
    _, top, _, tall = cv2.boundingRect(frames[0])
    floor = floor or top + tall
    h = floor - y
    crop = lambda k: k[y:y + h, x:x + w].copy()
    jobs.append((name, [(crop((inside or {}).get(i, filled(ink))), crop(ink)) for i, ink in enumerate(frames)]))
    figures[name] = {"width": round(w / h, 4), "tall": round(h / (floor - top), 4), "frames": len(frames)}
    try:
        hx, _, hw = hair(frames[0])
        figures[name] |= {"x": round((hx + hw / 2 - x) / w, 4), "head": round(hw / (floor - top), 4)}
    except ValueError:
        pass  # a thing, not him


def write(name, frames):
    h, w = frames[0][0].shape
    body = "".join(f'<g><path fill="#fff" d="{path(white, i * w)}"/><path fill="#15181a" d="{path(ink, i * w)}"/></g>' for i, (white, ink) in enumerate(frames))
    (ROOT / f"public/ui/me/{name}.svg").write_text(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w * len(frames)} {h}">{body}</svg>')


def pairs(first, second, names, mirrored=()):
    for name, a, b in zip(names, cells(first, 3, 2), cells(second, 3, 2)):
        b, score = lined_up(a, b[:, ::-1].copy() if name in mirrored else b)
        print(f"{name}: frames match {score:.2f}")
        save(name, [a, b])


def haul():
    """Four pulls, then looking over the edge, then the jump. The rope stays in one place."""
    one, two, _, four, look, jump = cells("haul", 3, 2)
    done, place = [], None
    for ink in (one, two, one[:, ::-1].copy(), four):
        x, y, w, h = cv2.boundingRect(ink)
        rope = np.flatnonzero(ink[y + h - 12])  # only the rope reaches this low
        middle = (rope[0] + rope[-1]) // 2
        shoes = ink.copy()
        shoes[:, middle - 40:middle + 40] = 0
        _, sy, _, sh = cv2.boundingRect(shoes)
        place = place or (middle, sy + sh)
        done.append(moved(ink, place[0] - middle, place[1] - (sy + sh)))
    x, floor = place
    for ink in (look, jump):
        hx, _, hw = hair(ink)
        _, y, _, h = cv2.boundingRect(ink)
        done.append(moved(ink, x - (hx + hw // 2), floor - (y + h)))
    # His face is open at the bottom where the edge hides it: close it before filling.
    n, label, stats, _ = cv2.connectedComponentsWithStats(done[4], connectivity=8)
    fx, fy, fw, fh, _ = stats[1 + int(np.argmax(stats[1:, 4]))]
    shut = done[4].copy()
    row = np.flatnonzero(label[fy + fh - 6] == 1 + int(np.argmax(stats[1:, 4])))
    shut[fy + fh - 6:fy + fh, row[0]:row[-1]] = 1
    save("haul", done, floor, {4: filled(shut)})
    figures["haul"]["x"] = round((x - cv2.boundingRect(np.maximum.reduce(done))[0] + 6) / (cv2.boundingRect(np.maximum.reduce(done))[2] + 12), 4)


pairs("works-1", "works-2", ["cypherlab", "mediconcen", "vote", "3ccash", "temple", "xiyou"])
pairs("life-1", "life-2", ["betcorgi", "sit", "stamp", "robots", "gym", "bye"], mirrored=("bye",))
haul()
for name, ink in zip(["flask", "crt", "walk", "sleep"], cells("things", 4, 1, 0, 500 / 1024)):
    save(name, [ink])
for name, ink in zip(["mug", "plane", "bulb", "plant", "paper", "bubble", "arrow", "bug"], cells("things", 4, 2, 500 / 1024)):
    if name in ("mug", "plane", "plant", "bug"):
        save(name, [ink])
with Pool(6) as pool:
    pool.starmap(write, jobs)
kind = "{ width: number; tall: number; frames: number; x?: number; head?: number }"
(ROOT / "src/figures.ts").write_text(
    "// Generated by tools/figures/build.py. width: one frame, over its height. tall: that height, over the first frame's.\n"
    "// x: the middle of his head across the frame. head: how wide his hair is, over the first frame's height.\n"
    f"export const figures: Record<string, {kind}> = {json.dumps(figures, indent=2)};\n"
)
