"""Finishing pass for every piece of generated art (see docs/ESTILO-ARTE.md).

Turns an image into a cheap 1950s screen print so that all assets share the same
look, whatever model generated them:

  1. every pixel is reduced to the six-ink palette; in-between tones become a
     45 degree halftone dot screen between the two nearest inks, flat areas stay flat
  2. each ink is printed slightly out of register (1-3 px)
  3. paper grain, fibres and worn ink are added on top

Transparency is kept, so symbols and sprite pieces can go through it too.

Usage:
  python tools/acabamento.py in.png [more.png ...] -o out_dir [--size 512] [--seed 7]
"""

import argparse
import hashlib
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

# Printing order matters: later inks overprint earlier ones.
INKS = {
    "creme": "#efe3c8",
    "amarelo": "#f2c14e",
    "verde": "#7fb069",
    "vermelho": "#c8322b",
    "azul": "#1f3a5f",
    "preto": "#1c1714",
}
# Out-of-register offset of each ink, in pixels at 1024 px.
OFFSETS = {
    "creme": (0, 0),
    "amarelo": (2, -1),
    "verde": (-1, 2),
    "vermelho": (-2, 1),
    "azul": (1, 2),
    "preto": (0, 0),
}
NAMES = list(INKS)
PALETTE = np.array([[int(h[i:i + 2], 16) for i in (1, 3, 5)] for h in INKS.values()], np.float32)

# Below this mix the pixel is printed as one flat ink, above it the halftone kicks in.
FLAT_THRESHOLD = 0.3
SCREEN_PERIOD = 10.0  # halftone cell size in pixels at 1024 px
MIN_SCREEN_PERIOD = 6.0


def to_lab(rgb):
    """sRGB (0-255) to CIE Lab, so 'nearest ink' matches what the eye sees."""
    c = rgb / 255.0
    c = np.where(c > 0.04045, ((c + 0.055) / 1.055) ** 2.4, c / 12.92)
    m = np.array([[0.4124, 0.3576, 0.1805], [0.2126, 0.7152, 0.0722], [0.0193, 0.1192, 0.9505]], np.float32)
    xyz = c @ m.T / np.array([0.9505, 1.0, 1.089], np.float32)
    f = np.where(xyz > 0.008856, np.cbrt(xyz), 7.787 * xyz + 16 / 116)
    return np.stack([116 * f[..., 1] - 16, 500 * (f[..., 0] - f[..., 1]), 200 * (f[..., 1] - f[..., 2])], -1)


def halftone_screen(h, w, period):
    """Classic round-dot screen at 45 degrees, values in 0..1."""
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    u = (x + y) / np.sqrt(2) * 2 * np.pi / period
    v = (x - y) / np.sqrt(2) * 2 * np.pi / period
    return (np.cos(u) * np.cos(v) + 1) / 2


def separate(rgb, scale):
    """Index map of which ink prints each pixel."""
    lab = to_lab(rgb)
    pal = to_lab(PALETTE)
    d = np.linalg.norm(lab[..., None, :] - pal[None, None], axis=-1)
    order = np.argsort(d, axis=-1)
    a, b = order[..., 0], order[..., 1]
    da = np.take_along_axis(d, a[..., None], -1)[..., 0]
    db = np.take_along_axis(d, b[..., None], -1)[..., 0]
    mix = da / (da + db + 1e-6)  # 0 = exactly ink a, 0.5 = halfway to ink b
    screen = halftone_screen(*rgb.shape[:2], max(SCREEN_PERIOD * scale, MIN_SCREEN_PERIOD))
    use_b = (mix > FLAT_THRESHOLD) & (screen < (mix - FLAT_THRESHOLD) / (0.5 - FLAT_THRESHOLD) * 0.5)
    return np.where(use_b, b, a)


def misregister(index, scale):
    out = np.zeros(index.shape + (3,), np.float32)
    out[:] = PALETTE[0]
    covered = np.zeros(index.shape, bool)
    for i, name in enumerate(NAMES):
        mask = index == i
        dx, dy = (round(o * scale) for o in OFFSETS[name])
        mask = np.roll(np.roll(mask, dy, 0), dx, 1)
        out[mask] = PALETTE[i]
        covered |= mask
    # Gaps left by the shift show the ink that was meant to be there.
    out[~covered] = PALETTE[index[~covered]]
    return out


def paper(h, w, scale, rng):
    """Multiplicative paper texture: soft blotches, fine grain and a few fibres."""
    def noise(size, blur):
        n = Image.fromarray((rng.random((h, w)) * 255).astype(np.uint8))
        return np.asarray(n.filter(ImageFilter.GaussianBlur(blur * scale)), np.float32) / 255

    blotch = noise(1, 24) - 0.5
    grain = rng.random((h, w)).astype(np.float32) - 0.5
    tex = 1 + blotch * 0.10 + grain * 0.07
    fibres = Image.new("L", (w, h), 0)
    px = fibres.load()
    for _ in range(int(h * w / 9000)):
        x, y = rng.integers(0, w), rng.integers(0, h)
        ang, length = rng.random() * np.pi, int(rng.integers(6, 22) * scale)
        for t in range(length):
            xx, yy = int(x + np.cos(ang) * t), int(y + np.sin(ang) * t)
            if 0 <= xx < w and 0 <= yy < h:
                px[xx, yy] = 60
    tex -= np.asarray(fibres.filter(ImageFilter.GaussianBlur(0.6)), np.float32) / 255 * 0.5
    return tex[..., None]


def worn_ink(index, rng):
    """Tiny specks where the ink did not take, only on dark inks."""
    specks = rng.random(index.shape) < 0.004
    dark = np.isin(index, [NAMES.index("azul"), NAMES.index("preto"), NAMES.index("vermelho")])
    return specks & dark


def finish(path, out_dir, size=None, seed=None):
    img = Image.open(path).convert("RGBA")
    if size:
        img.thumbnail((size, size), Image.LANCZOS)
    rgba = np.asarray(img, np.float32)
    alpha = rgba[..., 3]
    scale = max(img.size) / 1024
    if seed is None:
        seed = int(hashlib.md5(Path(path).name.encode()).hexdigest()[:8], 16)
    rng = np.random.default_rng(seed)

    # Smooth away fine detail first: a print has big shapes, not micro texture.
    smooth = img.convert("RGB").filter(ImageFilter.MedianFilter(max(3, round(5 * scale) | 1)))
    index = separate(np.asarray(smooth, np.float32), scale)
    out = misregister(index, scale)
    out[worn_ink(index, rng)] = PALETTE[0]
    out *= paper(*index.shape, scale, rng)
    out = np.clip(out, 0, 255)

    result = Image.fromarray(np.dstack([out, alpha]).astype(np.uint8), "RGBA")
    dest = Path(out_dir) / Path(path).with_suffix(".png").name
    dest.parent.mkdir(parents=True, exist_ok=True)
    result.save(dest)
    return dest


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("images", nargs="+")
    p.add_argument("-o", "--out", required=True, help="output folder")
    p.add_argument("--size", type=int, help="fit the longest side to this many pixels")
    p.add_argument("--seed", type=int, help="fixed seed (default: derived from the file name)")
    a = p.parse_args()
    for f in a.images:
        print(finish(f, a.out, a.size, a.seed))
