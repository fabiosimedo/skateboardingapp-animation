"""Cria a arte do shape para o modelo 3D: fundo preto e a logo da foto, ampliada e com borda nitida.
Uso: python3 ferramentas/textura_shape.py imagens filmes3d/shape.png"""
import sys
import numpy as np
from PIL import Image, ImageDraw, ImageFilter
foto = Image.open(f"{sys.argv[1]}/brand_deck_avif.png").convert("L").crop((188, 45, 411, 855))  # so a madeira
K = 6; W, H = foto.width * K, foto.height * K
# Centro e raio da logo, achados pela metade branca.
a = np.asarray(foto); ys, xs = np.where(a > 170); ok = (ys > 280) & (ys < 520)
y0, y1, x1 = ys[ok].min(), ys[ok].max(), xs[ok].max()
cy, r = (y0 + y1) / 2, (y1 - y0) / 2 + .5; cx = x1 - r
g = np.asarray(foto.resize((W, H), Image.BICUBIC).filter(ImageFilter.GaussianBlur(2.2))).astype(float)
b = np.clip((g - 112) / 30, 0, 1)
yy, xx = np.mgrid[0:H, 0:W]; d = np.hypot(xx / K - cx, yy / K - cy)
b *= np.clip((r + .6 - d) * K, 0, 1)
im = Image.fromarray((20 + b * 225).astype("uint8"))
p = ImageDraw.Draw(im)
for sy in (-1, 1):          # furos dos eixos, medidos na foto
    for dy in (174, 232):
        for dx in (-26, 26):
            x, y = W / 2 + dx * K, H / 2 + sy * dy * K; p.ellipse((x - 21, y - 21, x + 21, y + 21), fill=4, outline=58, width=4)
im.convert("RGB").save(sys.argv[2]); print(im.size, "logo", cx, cy, r)
