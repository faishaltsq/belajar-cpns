"""Mini library gambar figural CAT (hitam-putih) untuk paket 2026.

Sel digambar di koordinat satuan 0..1. Elemen:
  ('shape', kind, cx, cy, r, filled, rot)   kind: circle square tri diamond star hex pent cross
  ('arrow', cx, cy, length, angle_deg, double)
  ('line', x0, y0, x1, y1)
  ('dot', x, y, r)               titik hitam
  ('ring', x, y, r)              titik putih
  ('ticks', x0, y0, x1, y1, n)   garis dengan n tanda silang kecil
  ('text', x, y, s, size)
"""
import math
from PIL import Image, ImageDraw, ImageFont

S = 120          # ukuran sel (px)
LW = 3
BLACK = (17, 17, 17)

def _font(sz):
    for f in ("arialbd.ttf", "Arial Bold.ttf", "DejaVuSans-Bold.ttf", "arial.ttf"):
        try:
            return ImageFont.truetype(f, sz)
        except OSError:
            pass
    return ImageFont.load_default()

def _poly(cx, cy, r, n, rot):
    a0 = math.radians(rot - 90)
    return [(cx + r * math.cos(a0 + 2 * math.pi * i / n), cy + r * math.sin(a0 + 2 * math.pi * i / n)) for i in range(n)]

def _rotpts(pts, cx, cy, rot):
    a = math.radians(rot)
    return [(cx + (x - cx) * math.cos(a) - (y - cy) * math.sin(a), cy + (x - cx) * math.sin(a) + (y - cy) * math.cos(a)) for x, y in pts]

def draw_el(d, el, ox, oy, s):
    P = lambda u, v: (ox + u * s, oy + v * s)
    t = el[0]
    if t == 'shape':
        _, kind, u, v, r, filled, rot = el
        cx, cy = P(u, v); rr = r * s
        fill = BLACK if filled else 'white'
        if kind == 'circle':
            d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=fill, outline=BLACK, width=LW)
        elif kind == 'square':
            pts = _rotpts([(cx - rr, cy - rr), (cx + rr, cy - rr), (cx + rr, cy + rr), (cx - rr, cy + rr)], cx, cy, rot)
            d.polygon(pts, fill=fill, outline=BLACK, width=LW)
        elif kind in ('tri', 'diamond', 'pent', 'hex'):
            n = {'tri': 3, 'diamond': 4, 'pent': 5, 'hex': 6}[kind]
            pts = _poly(cx, cy + (rr * 0.15 if kind == 'tri' else 0), rr * (1.15 if kind == 'tri' else 1), n, rot)
            d.polygon(pts, fill=fill, outline=BLACK, width=LW)
        elif kind == 'star':
            pts = []
            for i in range(10):
                rad = rr if i % 2 == 0 else rr * 0.45
                a = math.radians(rot - 90 + 36 * i)
                pts.append((cx + rad * math.cos(a), cy + rad * math.sin(a)))
            d.polygon(pts, fill=fill, outline=BLACK, width=LW)
        elif kind == 'cross':
            w = rr * 0.35
            pts = [(cx - w, cy - rr), (cx + w, cy - rr), (cx + w, cy - w), (cx + rr, cy - w), (cx + rr, cy + w), (cx + w, cy + w),
                   (cx + w, cy + rr), (cx - w, cy + rr), (cx - w, cy + w), (cx - rr, cy + w), (cx - rr, cy - w), (cx - w, cy - w)]
            d.polygon(_rotpts(pts, cx, cy, rot), fill=fill, outline=BLACK, width=LW)
        elif kind == 'half':   # lingkaran setengah hitam; rot = arah sisi hitam
            d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill='white', outline=BLACK, width=LW)
            d.pieslice([cx - rr, cy - rr, cx + rr, cy + rr], rot - 90, rot + 90, fill=BLACK)
        elif kind == 'quarter':  # lingkaran dengan seperempat hitam
            d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill='white', outline=BLACK, width=LW)
            d.pieslice([cx - rr, cy - rr, cx + rr, cy + rr], rot - 90, rot, fill=BLACK)
    elif t == 'arrow':
        _, u, v, ln, ang, double = el
        cx, cy = P(u, v); L = ln * s / 2; a = math.radians(ang)
        hx, hy = cx + L * math.cos(a), cy - L * math.sin(a)
        tx, ty = cx - L * math.cos(a), cy + L * math.sin(a)
        d.line([(tx, ty), (hx, hy)], fill=BLACK, width=LW + 1)
        heads = [(hx, hy, a)] + ([(tx, ty, a + math.pi)] if double else [])
        for x, y, aa in heads:
            w = L * 0.45
            p1 = (x - w * math.cos(aa - 0.45), y + w * math.sin(aa - 0.45))
            p2 = (x - w * math.cos(aa + 0.45), y + w * math.sin(aa + 0.45))
            d.polygon([(x, y), p1, p2], fill=BLACK)
    elif t == 'line':
        _, u0, v0, u1, v1 = el
        d.line([P(u0, v0), P(u1, v1)], fill=BLACK, width=LW)
    elif t in ('dot', 'ring'):
        _, u, v, r = el
        cx, cy = P(u, v); rr = r * s
        d.ellipse([cx - rr, cy - rr, cx + rr, cy + rr], fill=BLACK if t == 'dot' else 'white', outline=BLACK, width=LW)
    elif t == 'ticks':
        _, u0, v0, u1, v1, n = el
        x0, y0 = P(u0, v0); x1, y1 = P(u1, v1)
        d.line([(x0, y0), (x1, y1)], fill=BLACK, width=LW)
        dx, dy = x1 - x0, y1 - y0; ln = math.hypot(dx, dy); nx, ny = -dy / ln, dx / ln
        for i in range(n):
            f = 0.5 + (i - (n - 1) / 2) * 0.11
            mx, my = x0 + dx * f, y0 + dy * f
            d.line([(mx - nx * 8, my - ny * 8), (mx + nx * 8, my + ny * 8)], fill=BLACK, width=LW)
    elif t == 'text':
        _, u, v, txt, sz = el
        f = _font(int(sz * s))
        x, y = P(u, v)
        d.text((x, y), txt, fill=BLACK, font=f, anchor='mm')

def cell(d, items, x, y, s=S, frame=True, qmark=False):
    if frame:
        d.rectangle([x, y, x + s, y + s], outline=BLACK, width=LW)
    if qmark:
        d.text((x + s / 2, y + s / 2), '?', fill=BLACK, font=_font(int(s * 0.5)), anchor='mm')
        return
    for el in items:
        draw_el(d, el, x, y, s)

def _label(d, x, y, s, txt):
    d.text((x + s / 2, y), txt, fill=BLACK, font=_font(22), anchor='mt')

def _canvas(w, h):
    img = Image.new('RGB', (int(w), int(h)), 'white')
    return img, ImageDraw.Draw(img)

GAP = 22
PAD = 24

def series(problem, options, path, numbered=True):
    """problem: list sel (None = '?'); options: 5 sel."""
    n = len(problem)
    w = PAD * 2 + max(n, 5) * S + (max(n, 5) - 1) * GAP
    h = PAD + 30 + S + 40 + S + 34 + PAD
    img, d = _canvas(w, h)
    y0 = PAD + (30 if numbered else 0)
    x0 = (w - (n * S + (n - 1) * GAP)) / 2
    for i, c in enumerate(problem):
        x = x0 + i * (S + GAP)
        if numbered:
            d.text((x + S / 2, PAD), str(i + 1), fill=BLACK, font=_font(22), anchor='mt')
        cell(d, c or [], x, y0, qmark=c is None)
    _options(d, options, w, y0 + S + 40)
    img.save(path)

def _options(d, options, w, y):
    x0 = (w - (5 * S + 4 * GAP)) / 2
    for i, c in enumerate(options):
        x = x0 + i * (S + GAP)
        cell(d, c, x, y)
        _label(d, x, y + S + 6, S, 'ABCDE'[i])

def analogy(a, b, c, options, path):
    w = PAD * 2 + 5 * S + 4 * GAP
    h = PAD + S + 40 + S + 34 + PAD
    img, d = _canvas(w, h)
    sep = 34
    tot = 4 * S + 3 * sep
    x0 = (w - tot) / 2
    xs = [x0 + i * (S + sep) for i in range(4)]
    for x, c_ in zip(xs, [a, b, c, None]):
        cell(d, c_ or [], x, PAD, qmark=c_ is None)
    for i, sym in enumerate([':', '=', ':']):
        d.text((xs[i] + S + sep / 2, PAD + S / 2), sym, fill=BLACK, font=_font(30), anchor='mm')
    _options(d, options, w, PAD + S + 40)
    img.save(path)

def matrix(cells9, options, path):
    """cells9: 9 sel baris demi baris, None = '?'."""
    m = 3 * S
    w = PAD * 2 + 5 * S + 4 * GAP
    h = PAD + m + 40 + S + 34 + PAD
    img, d = _canvas(w, h)
    x0 = (w - m) / 2
    for i, c in enumerate(cells9):
        cell(d, c or [], x0 + (i % 3) * S, PAD + (i // 3) * S, qmark=c is None)
    _options(d, options, w, PAD + m + 40)
    img.save(path)

def odd(options, path):
    w = PAD * 2 + 5 * S + 4 * GAP
    h = PAD + S + 34 + PAD
    img, d = _canvas(w, h)
    _options(d, options, w, PAD)
    img.save(path)

def number_figures(figs, path):
    """figs: list of (kind, label, center, corners) kind: tri|square|circle.
    corners: daftar angka di sekeliling bangun; center: angka/'?'."""
    fw, fh = 230, 220
    w = PAD * 2 + len(figs) * fw + (len(figs) - 1) * 30
    h = PAD * 2 + fh + 30
    img, d = _canvas(w, h)
    fbig, fsm = _font(30), _font(24)
    for i, (kind, label, center, corners) in enumerate(figs):
        ox = PAD + i * (fw + 30); oy = PAD
        cx, cy = ox + fw / 2, oy + fh / 2 + 8
        if kind == 'tri':
            pts = [(cx, cy - 75), (cx + 85, cy + 65), (cx - 85, cy + 65)]
            d.polygon(pts, outline=BLACK, width=LW)
            pos = [(cx, cy - 98), (cx + 78, cy - 10), (cx, cy + 90), (cx - 78, cy - 10)]
            cpos = (cx, cy + 22)
        elif kind == 'square':
            d.rectangle([cx - 65, cy - 65, cx + 65, cy + 65], outline=BLACK, width=LW)
            pos = [(cx - 82, cy - 82), (cx + 82, cy - 82), (cx + 82, cy + 82), (cx - 82, cy + 82)]
            cpos = (cx, cy)
        else:
            d.ellipse([cx - 68, cy - 68, cx + 68, cy + 68], outline=BLACK, width=LW)
            pos = [(cx, cy - 88), (cx + 90, cy), (cx, cy + 88), (cx - 90, cy)]
            cpos = (cx, cy)
        for (px, py), val in zip(pos, corners):
            if val is not None:
                d.text((px, py), str(val), fill=BLACK, font=fsm, anchor='mm')
        d.text(cpos, str(center), fill=BLACK, font=fbig, anchor='mm')
        d.text((cx, oy + fh + 22), label, fill=BLACK, font=_font(18), anchor='mm')
    img.save(path)

def table(rows, path, highlight=None):
    """Tabel angka sederhana; highlight = (r, c) sel yang ditanyakan."""
    cw, ch = 90, 60
    nr, nc = len(rows), len(rows[0])
    w, h = PAD * 2 + nc * cw, PAD * 2 + nr * ch
    img, d = _canvas(w, h)
    f = _font(26)
    for r in range(nr):
        for c in range(nc):
            x, y = PAD + c * cw, PAD + r * ch
            fill = (255, 214, 102) if highlight == (r, c) else 'white'
            d.rectangle([x, y, x + cw, y + ch], outline=BLACK, width=2, fill=fill)
            d.text((x + cw / 2, y + ch / 2), str(rows[r][c]), fill=BLACK, font=f, anchor='mm')
    img.save(path)
