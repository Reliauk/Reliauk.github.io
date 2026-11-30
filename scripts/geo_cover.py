"""Homepage cover: geometric (low-poly) treatment of the original illustration.

    python3 geo_cover.py <original.png> <out.webp> [--scale 2] [--seed 5]

The facet layout is ALWAYS computed on a fixed 1920x1080 grid with the given seed,
then drawn at 1920*scale x 1080*scale. Changing --scale only changes sharpness,
never the composition. (Do NOT recompute the triangulation at a higher resolution:
the random sampling changes and the figure comes out completely different.)

seed=5, scale=1 reproduces the cover approved on the canvas (cover-geo@1x.webp).
"""
import argparse
import numpy as np
import cv2
from scipy.spatial import Delaunay

ap = argparse.ArgumentParser()
ap.add_argument("src")
ap.add_argument("out")
ap.add_argument("--scale", type=int, default=1)
ap.add_argument("--seed", type=int, default=5)
ap.add_argument("--quality", type=int, default=90)
a = ap.parse_args()

S = a.scale
rng = np.random.default_rng(a.seed)
W, H = 1920, 1080
PAPER_BGR = np.array([237, 242, 248], np.float32)  # the drawing's paper colour; mapped to pure white

im = cv2.imread(a.src)
im = cv2.resize(im, (W, H), interpolation=cv2.INTER_AREA).astype(np.float32)
im = np.clip(im * (255 / PAPER_BGR), 0, 255)
gray = cv2.cvtColor(im.astype(np.uint8), cv2.COLOR_BGR2GRAY).astype(np.float32) / 255
fg = (gray < 0.965).astype(np.uint8)
fg = cv2.dilate(fg, np.ones((15, 15), np.uint8))
fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, np.ones((61, 61), np.uint8))

# facet vertices: some on strong edges, the rest scattered inside the figure, plus a coarse grid
edges = cv2.Canny(cv2.GaussianBlur(im, (0, 0), 3).astype(np.uint8), 40, 110)
ys, xs = np.nonzero(edges & (fg * 255))
pe = rng.choice(len(xs), size=min(400, len(xs)), replace=False)
fy, fx = np.nonzero(fg)
pi = rng.choice(len(fx), size=360, replace=False)
pts = np.vstack([np.stack([xs[pe], ys[pe]], 1), np.stack([fx[pi], fy[pi]], 1)]).astype(np.float32)
gy, gx = np.mgrid[0:H:180, 0:W:180]
pts = np.vstack([pts, np.stack([gx.ravel(), gy.ravel()], 1),
                 [[0, 0], [W - 1, 0], [0, H - 1], [W - 1, H - 1]]]).astype(np.float32)
tri = Delaunay(pts)

# 6-colour palette (BGR): white, two greys, two roses (#C57F78 / #965652), ink
PAL = np.array([[255, 255, 255], [232, 231, 236], [190, 186, 194],
                [120, 127, 197], [82, 86, 150], [40, 34, 40]], np.float32)

# 1) decide every facet's colour at 1x
facets = []
for s in tri.simplices:
    poly = pts[s].astype(np.int32)
    x0, y0 = poly.min(0)
    x1, y1 = poly.max(0) + 1
    sub = np.zeros((y1 - y0, x1 - x0), np.uint8)
    cv2.fillConvexPoly(sub, poly - [x0, y0], 1)
    m = sub.astype(bool)
    if not m.any():
        continue
    reg = im[y0:y1, x0:x1][m]
    if fg[y0:y1, x0:x1][m].mean() < 0.35:
        continue
    w = 1 + 3 * (1 - reg.mean(1) / 255)          # darker / redder pixels weigh more
    col = (reg * w[:, None]).sum(0) / w.sum()
    k = ((PAL - col) ** 2).sum(1).argmin()
    if rng.random() < 0.06:                        # a few facets shifted one tone, for roughness
        k = max(0, k - 1)
    facets.append((s, PAL[k]))

# 2) draw at the requested scale
WS, HS = W * S, H * S
geo = np.full((HS, WS, 3), 255, np.float32)
for s, col in facets:
    poly = np.round(pts[s] * S).astype(np.int32) if S > 1 else pts[s].astype(np.int32)
    cv2.fillConvexPoly(geo, poly, col.tolist(), lineType=cv2.LINE_8)

# 3) print grain + faint facet seams
grain = rng.normal(0, 1, (HS, WS)).astype(np.float32)
grain = cv2.GaussianBlur(grain, (0, 0), 0.7 * S)
ink = (255 - geo.mean(2)) / 255
geo = geo - (grain * 10 * np.clip(ink * 2, 0, 1))[..., None]
seam = cv2.Laplacian(cv2.cvtColor(np.clip(geo, 0, 255).astype(np.uint8), cv2.COLOR_BGR2GRAY), cv2.CV_32F)
b = 3 * S
seam[:b] = 0; seam[-b:] = 0; seam[:, :b] = 0; seam[:, -b:] = 0
if S > 1:
    seam = cv2.GaussianBlur(seam, (0, 0), 0.5 * S)
geo = geo + np.clip(seam, -40, 40)[..., None] * 0.25
geo = np.clip(geo, 0, 255)
cv2.imwrite(a.out, geo.astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, a.quality])
print(a.out, geo.shape[1], "x", geo.shape[0], "facets:", len(facets))
