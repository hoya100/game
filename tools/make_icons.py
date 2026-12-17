"""Generate the pixel-art crown app icons for the PWA (combat/icons/).
Run: python3 tools/make_icons.py   (needs Pillow)"""
from PIL import Image
import os

# 16x16 grid. . = background, o = outline, g = gold, h = highlight, d = dark gold, b = blue gem, r = red gem, f = flame
ART = [
    "................",
    "................",
    "................",
    "...o...oo...o...",
    "..oho.ohho.oho..",
    "..ogo.oggo.ogo..",
    "..oggoggggoggo..",
    "..oggggbbggggo..",
    "..ogrggbbggrgo..",
    "..oggggggggggo..",
    "..ohhhhhhhhhho..",
    "..oddddddddddo..",
    "...oooooooooo...",
    "................",
    "................",
    "................",
]
PAL = {
    "o": (20, 14, 8, 255),
    "g": (214, 166, 72, 255),
    "h": (255, 222, 140, 255),
    "d": (138, 96, 40, 255),
    "b": (90, 170, 255, 255),
    "r": (190, 50, 60, 255),
}
BG = (7, 8, 12, 255)
STONE = (28, 31, 42, 255)
STONE_HI = (44, 48, 62, 255)

def build(size, maskable=False):
    grid = 16
    base = Image.new("RGBA", (grid, grid), BG)
    px = base.load()
    # stone frame (not on maskable: the launcher crops edges)
    if not maskable:
        for i in range(grid):
            for (x, y) in ((i, 0), (i, grid - 1), (0, i), (grid - 1, i)):
                px[x, y] = STONE
        for i in range(1, grid - 1):
            px[i, 1] = STONE_HI
    for y, row in enumerate(ART):
        for x, c in enumerate(row):
            if c in PAL:
                px[x, y] = PAL[c]
    if maskable:
        # keep the crown inside the 80% safe zone: draw 16px art on a 20px canvas
        big = Image.new("RGBA", (20, 20), BG)
        big.paste(base, (2, 2))
        base = big
    return base.resize((size, size), Image.NEAREST)

out = os.path.join(os.path.dirname(__file__), "..", "combat", "icons")
os.makedirs(out, exist_ok=True)
build(192).save(os.path.join(out, "icon-192.png"))
build(512).save(os.path.join(out, "icon-512.png"))
build(512, maskable=True).save(os.path.join(out, "icon-maskable-512.png"))
build(180).convert("RGB").save(os.path.join(out, "apple-touch-icon.png"))
print("ok")
