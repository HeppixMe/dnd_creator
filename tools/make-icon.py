#!/usr/bin/env python3
"""Erzeugt das App-Logo als icon.svg, favicon.ico und icon-512.png.

Die Geometrie ist hier EINMAL definiert und wird in alle Formate ausgegeben,
damit Vektor- und Rasterfassung nie auseinanderlaufen.

Motiv: ein W20 von vorn. Aussen ein Sechseck, in der Mitte ein aufrechtes
Dreieck - dazwischen entstehen die zehn Facetten, die man bei einem echten
Ikosaeder aus dieser Blickrichtung sieht. Die Tiefe kommt allein aus der
Helligkeitsstaffelung der Facetten. Reine Polygone, keine Schrift und kein
Emoji, damit das Logo auf jeder Plattform identisch aussieht (das alte
icon.svg hing an der OS-Emoji-Schriftart und wurde je nach System anders
oder als Tofu dargestellt).

Einmalig ausfuehren; die Ergebnisse werden eingecheckt. Kein Build-Schritt
zur Laufzeit.

    python3 tools/make-icon.py
"""

import math
import os

from PIL import Image, ImageDraw

# --- Palette (identisch zu den CSS-Variablen in styles.css) -----------------
BG_OUTER = "#131a10"
BG_INNER = "#1f2a17"
GOLD = "#c9a227"
GOLD_DIM = "#8a6f1e"

FACE_MID = "#3f5228"
FACE_DARK = "#2b3a1c"
FACE_DARKER = "#22301a"

SIZE = 100.0          # Koordinatensystem / viewBox
SS = 16               # Supersampling-Faktor fuers Rastern


# --- Geometrie --------------------------------------------------------------
def _ring(radius, angles):
    """Punkte auf einem Kreis um (50,50); Winkel in Grad, 90 = oben."""
    return [
        (
            50.0 + radius * math.cos(math.radians(a)),
            50.0 - radius * math.sin(math.radians(a)),
        )
        for a in angles
    ]


H = _ring(41.0, [90, 30, 330, 270, 210, 150])   # H0 oben, dann im Uhrzeigersinn
T = _ring(22.8, [90, 330, 210])                 # T0 oben, T1 rechts, T2 links

# (Polygon, Fuellfarbe) - von hinten nach vorn gezeichnet.
FACETS = [
    ([T[0], H[5], H[0]], FACE_DARK),
    ([T[0], H[0], H[1]], FACE_DARKER),
    ([T[1], H[1], H[2]], FACE_DARK),
    ([T[1], H[2], H[3]], FACE_DARKER),
    ([T[2], H[3], H[4]], FACE_DARK),
    ([T[2], H[4], H[5]], FACE_DARKER),
    ([T[0], H[1], T[1]], FACE_MID),
    ([T[1], H[3], T[2]], FACE_MID),
    ([T[2], H[5], T[0]], FACE_MID),
]

# Die vordere Flaeche bleibt Gold - das macht das Motiv auch bei 16 px
# unterscheidbar und setzt den Akzent der Waldelfen-Palette.
FRONT = [T[0], T[1], T[2]]

# Innenkanten vom Mitteldreieck zu den Sechseckecken.
EDGES = [
    (T[0], H[0]), (T[1], H[2]), (T[2], H[4]),
    (T[0], H[1]), (T[1], H[3]), (T[2], H[5]),
]


# --- SVG --------------------------------------------------------------------
def _pts(points):
    return " ".join(f"{x:.2f},{y:.2f}" for x, y in points)


def write_svg(path):
    facets = "\n".join(
        f'    <polygon points="{_pts(poly)}" fill="{col}"/>' for poly, col in FACETS
    )
    edges = "\n".join(
        f'    <line x1="{a[0]:.2f}" y1="{a[1]:.2f}" x2="{b[0]:.2f}" y2="{b[1]:.2f}"/>'
        for a, b in EDGES
    )
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="D&amp;D Creator">
  <defs>
    <radialGradient id="bg" cx="50%" cy="36%" r="74%">
      <stop offset="0%" stop-color="{BG_INNER}"/>
      <stop offset="100%" stop-color="{BG_OUTER}"/>
    </radialGradient>
  </defs>
  <rect width="100" height="100" rx="16" fill="url(#bg)"/>
  <g>
{facets}
  </g>
  <polygon points="{_pts(FRONT)}" fill="{GOLD}"/>
  <g stroke="{GOLD_DIM}" stroke-width="1.8" stroke-linecap="round">
{edges}
  </g>
  <g fill="none" stroke="{GOLD}" stroke-width="2.8" stroke-linejoin="round">
    <polygon points="{_pts(H)}"/>
    <polygon points="{_pts(FRONT)}"/>
  </g>
</svg>
"""
    with open(path, "w", encoding="utf-8") as fh:
        fh.write(svg)


# --- Raster -----------------------------------------------------------------
def render(px):
    """Das Motiv bei px x px rastern (supersampled, dann verkleinert)."""
    n = px * SS
    k = n / SIZE

    def s(points):
        return [(x * k, y * k) for x, y in points]

    img = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)

    # Hintergrund: radialer Verlauf in Ringen (PIL kennt keine Verlaeufe),
    # anschliessend auf die abgerundete Silhouette beschnitten.
    d.rectangle([0, 0, n, n], fill=BG_OUTER)
    ci = tuple(int(BG_INNER[i:i + 2], 16) for i in (1, 3, 5))
    co = tuple(int(BG_OUTER[i:i + 2], 16) for i in (1, 3, 5))
    steps = 28
    for i in range(steps, 0, -1):
        t = i / steps
        col = tuple(int(co[j] + (ci[j] - co[j]) * (1 - t)) for j in range(3))
        r = 74 * k * t
        d.ellipse([50 * k - r, 36 * k - r, 50 * k + r, 36 * k + r], fill=col)

    mask = Image.new("L", (n, n), 0)
    ImageDraw.Draw(mask).rounded_rectangle(
        [0, 0, n - 1, n - 1], radius=int(16 * k), fill=255
    )
    img.putalpha(mask)

    d = ImageDraw.Draw(img)
    for poly, col in FACETS:
        d.polygon(s(poly), fill=col)
    d.polygon(s(FRONT), fill=GOLD)

    tw = max(1, int(1.8 * k))
    for a, b in EDGES:
        d.line(s([a, b]), fill=GOLD_DIM, width=tw)

    ew = max(1, int(2.8 * k))
    d.line(s(H + [H[0]]), fill=GOLD, width=ew, joint="curve")
    d.line(s(FRONT + [FRONT[0]]), fill=GOLD, width=ew, joint="curve")

    return img.resize((px, px), Image.LANCZOS)


def main():
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    svg_path = os.path.join(root, "icon.svg")
    ico_path = os.path.join(root, "favicon.ico")
    png_path = os.path.join(root, "icon-512.png")

    write_svg(svg_path)
    print(f"geschrieben: {svg_path}")

    sizes = [16, 32, 48, 64, 128, 256]
    frames = [render(p) for p in sizes]
    frames[-1].save(
        ico_path,
        format="ICO",
        sizes=[(p, p) for p in sizes],
        append_images=frames[:-1],
    )
    print(f"geschrieben: {ico_path}  ({', '.join(f'{p}x{p}' for p in sizes)})")

    render(512).save(png_path, format="PNG", optimize=True)
    print(f"geschrieben: {png_path}")


if __name__ == "__main__":
    main()
