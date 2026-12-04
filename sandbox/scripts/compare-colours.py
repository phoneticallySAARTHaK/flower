"""Compares a render's flower colours with a reference photo's: brightness percentiles of the flower's pixels.
Usage: python3 scripts/compare-colours.py <render.png> <x0,y0,x1,y1> <photo> <x0,y0,x1,y1> [red|white]
Pixels count as flower when they are red enough (red) or bright and not grey-blue (white)."""
import sys
from PIL import Image

def flower(path, box, kind):
    px = Image.open(path).convert('RGB').crop(tuple(int(v) for v in box.split(','))).get_flattened_data()
    if kind == 'red':
        keep = [p for p in px if p[0] > 1.8 * max(p[1], p[2]) and p[0] > 30]
    else:
        keep = [p for p in px if min(p) > 120 and p[0] >= p[2]]
    return sorted(keep, key=lambda p: 0.2126 * p[0] + 0.7152 * p[1] + 0.0722 * p[2])

kind = sys.argv[5] if len(sys.argv) > 5 else 'red'
for name, path, box in (('render', sys.argv[1], sys.argv[2]), ('photo', sys.argv[3], sys.argv[4])):
    px = flower(path, box, kind)
    qs = '  '.join(f"q{int(q * 100):02d} #{'%02X%02X%02X' % px[int(q * (len(px) - 1))]}" for q in (0.05, 0.25, 0.5, 0.75, 0.95))
    print(f'{name:6} {qs}')
