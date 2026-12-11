#!/usr/bin/env python3
"""Small, dependency-free helpers behind docs/research/beautiful-flower-photo.md.

  python3 docs/research/beautiful-flower-photo-tools.py dof
      depth-of-field / background-blur table for the photo setups.
  python3 docs/research/beautiful-flower-photo-tools.py hdri DIR [--crops OUTDIR]
      light-direction summary of 1k Radiance .hdr files in DIR (Poly Haven, CC0);
      with --crops, also writes PPM crops of what an 85 mm camera would see behind the bouquet (azimuths every 45 deg).
Pure python (no numpy/Pillow) so it runs on a clean machine.
"""
import math, sys, os, glob

# ---------------------------------------------------------------- depth of field
def dof(f, N, s, c):
    """thin-lens DOF. f,s,c in mm. returns (near, far, total) in mm (far may be inf)."""
    H = f * f / (N * c) + f
    near = s * (H - f) / (H + s - 2 * f)
    far = s * (H - f) / (H - s) if s < H else math.inf
    return near, far, far - near

def blur_disc(f, N, s, d):
    """diameter (mm, on the sensor) of the blur disc of a point at distance d when focused at s."""
    return (f * f / (N * (s - f))) * abs(d - s) / d

def cmd_dof():
    sw, sh = 24.0, 32.0            # sensor in portrait, 3:4 crop of 24x36 full frame
    c = 0.030                      # classic full-frame circle of confusion, mm (0.03 = diagonal/1500)
    subject_h = 450.0              # mm: cone + asters, tall side of the frame to fill
    print("sensor %.0fx%.0f mm portrait (3:4 crop of full frame), CoC %.3f mm, framed subject height %.0f mm" % (sw, sh, c, subject_h))
    print("f(mm)  N     s(m)   DOF(cm)  background 1.5 m behind subject: blur disc, as % of frame height | background at infinity")
    for f in (50, 85, 100, 135):
        m = sh / subject_h
        s = f * (1 + 1 / m)         # subject distance for that framing
        for N in (1.8, 2.8, 4.0, 5.6):
            near, far, tot = dof(f, N, s, c)
            bd = blur_disc(f, N, s, s + 1500)
            binf = f * f / (N * (s - f))
            print("%4d  f/%-4.1f %5.2f  %6.1f   %.2f mm = %4.1f%%                 %.2f mm = %4.1f%%" % (f, N, s / 1000, tot / 10, bd, 100 * bd / sh, binf, 100 * binf / sh))
    print("\nAiry disc (diffraction) = 2.44*0.55um*N ; N=8: %.1f um, N=11: %.1f um, N=16: %.1f um (CoC budget 30 um)" % tuple(2.44 * 0.55 * n for n in (8, 11, 16)))

# ---------------------------------------------------------------- hdri
def read_hdr(path):
    """Radiance .hdr (new-style RLE or flat) -> (w, h, list of (r,g,b) linear floats row-major)."""
    with open(path, 'rb') as fh:
        data = fh.read()
    p = 0
    while True:                       # header lines until blank line
        e = data.index(b'\n', p)
        line = data[p:e]; p = e + 1
        if line == b'': break
    e = data.index(b'\n', p); res = data[p:e].split(); p = e + 1
    assert res[0] == b'-Y' and res[2] == b'+X', res
    h, w = int(res[1]), int(res[3])
    px = []
    for _ in range(h):
        if data[p] == 2 and data[p + 1] == 2 and (data[p + 2] << 8 | data[p + 3]) == w:
            p += 4
            ch = [bytearray(w) for _ in range(4)]
            for k in range(4):
                x = 0
                while x < w:
                    n = data[p]; p += 1
                    if n > 128:
                        n -= 128; v = data[p]; p += 1
                        ch[k][x:x + n] = bytes([v]) * n
                    else:
                        ch[k][x:x + n] = data[p:p + n]; p += n
                    x += n
            for x in range(w):
                e_ = ch[3][x]
                if e_ == 0: px.append((0.0, 0.0, 0.0))
                else:
                    f = math.ldexp(1.0, e_ - 136)
                    px.append((ch[0][x] * f, ch[1][x] * f, ch[2][x] * f))
        else:
            for x in range(w):
                r, g, b, e_ = data[p:p + 4]; p += 4
                f = math.ldexp(1.0, e_ - 136) if e_ else 0.0
                px.append((r * f, g * f, b * f))
    return w, h, px

def lum(c): return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2]

def srgb8(v):
    v = max(0.0, min(1.0, v))
    return int(round(255 * (12.92 * v if v <= 0.0031308 else 1.055 * v ** (1 / 2.4) - 0.055)))

def analyse(path):
    w, h, px = read_hdr(path)
    cw, ch_ = 32, 16                      # coarse cells (11.25 deg)
    cells = [[0.0] * cw for _ in range(ch_)]
    tot = 0.0; rs = gs = bs = 0.0
    up = 0.0
    for y in range(h):
        lat = (0.5 - (y + 0.5) / h) * math.pi
        wgt = math.cos(lat)
        for x in range(w):
            c = px[y * w + x]; L = lum(c) * wgt
            cells[y * ch_ // h][x * cw // w] += L; tot += L
            rs += c[0] * wgt; gs += c[1] * wgt; bs += c[2] * wgt
            if lat > 0: up += L
    flat = sorted(((cells[j][i], i, j) for j in range(ch_) for i in range(cw)), reverse=True)
    top = []
    for e, i, j in flat[:3]:
        az = (i + 0.5) / cw * 360 - 180        # degrees from image centre, + = right
        el = 90 - (j + 0.5) / ch_ * 180
        top.append("%+.0f deg az / %+.0f deg el (%.0f%% of light)" % (az, el, 100 * e / tot))
    # share of light from the 5% brightest cells = how "directional" the lighting is
    n5 = max(1, len(flat) // 20)
    share5 = sum(e for e, _, _ in flat[:n5]) / tot
    # peak/mean luminance in the sky/window sense
    lums = sorted(lum(c) for c in px)
    med, p99, mx = lums[len(lums) // 2], lums[int(len(lums) * 0.99)], lums[-1]
    return dict(w=w, h=h, top=top, share5=share5, rb=rs / bs, up=up / tot, med=med, p99=p99, mx=mx, px=px)

def crop(res, az, el, hfov, vfov, ow=96, oh=128, exposure=1.0):
    """what a camera looking at (az, el) degrees sees, nearest-sample, linear exposure -> sRGB bytes."""
    w, h, px = res['w'], res['h'], res['px']
    out = bytearray()
    for j in range(oh):
        for i in range(ow):
            a = az + (i / (ow - 1) - 0.5) * hfov
            e = el + (0.5 - j / (oh - 1)) * vfov
            x = int(((a + 180) % 360) / 360 * w) % w
            y = min(h - 1, max(0, int((90 - e) / 180 * h)))
            c = px[y * w + x]
            out += bytes(srgb8(v * exposure) for v in c)
    return ow, oh, bytes(out)

def cmd_hdri(argv):
    d = argv[0]
    outdir = argv[argv.index('--crops') + 1] if '--crops' in argv else None
    for f in sorted(glob.glob(os.path.join(d, '*.hdr'))):
        r = analyse(f)
        name = os.path.basename(f)[:-4]
        print("%-26s top lights: %s | 5%% of cells carry %.0f%% of light | R/B %.2f | upper hemisphere %.0f%% | peak/median %.0fx" % (
            name, "; ".join(r['top'][:2]), 100 * r['share5'], r['rb'], 100 * r['up'], r['mx'] / max(r['med'], 1e-9)))
        if outdir:
            os.makedirs(outdir, exist_ok=True)
            for az in range(-180, 180, 45):
                # 85 mm on 24x32 mm sees 16.1 x 21.3 deg; linear values, exposure 1.0 (no metering)
                ow, oh, b = crop(r, az, 5, 16.1, 21.3, exposure=1.0)
                with open(os.path.join(outdir, "%s_az%+04d.ppm" % (name, az)), 'wb') as fh:
                    fh.write(b"P6 %d %d 255\n" % (ow, oh) + b)

if __name__ == '__main__':
    if len(sys.argv) < 2 or sys.argv[1] not in ('dof', 'hdri'):
        print(__doc__); sys.exit(1)
    cmd_dof() if sys.argv[1] == 'dof' else cmd_hdri(sys.argv[2:])
