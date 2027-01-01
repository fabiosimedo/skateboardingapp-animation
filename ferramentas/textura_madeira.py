"""Cria a madeira clara (maple) da parte de cima do shape: veios no comprimento e os furos dos eixos.
Uso: python3 ferramentas/textura_madeira.py filmes3d/madeira.png"""
import sys
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage as nd
W, H = 1100, 3996
s = np.random.default_rng(7)
yy, xx = np.mgrid[0:H, 0:W].astype(float)
def ruido(sx, sy):
    a = nd.gaussian_filter(s.standard_normal((H // 4, W // 4)), (sy / 4, sx / 4), mode="reflect")
    a = nd.zoom(a, 4, order=1)[:H, :W]; return (a - a.mean()) / a.std()
# Aneis de crescimento: faixas largas que ondulam devagar ao longo do comprimento.
onda = xx / W * 9 + ruido(150, 700) * 0.9 + 1.3 * np.exp(-((xx - W * .56) / 190) ** 2) * np.cos(yy / H * 5.2 - .6) * 2
aneis = (0.5 + 0.5 * np.sin(onda * 2 * np.pi)) ** 3
fibra = nd.gaussian_filter(s.standard_normal((H, W)), (46, .9)); fibra /= fibra.std()
poros = nd.gaussian_filter(s.standard_normal((H, W)), (16, .7)); poros = np.clip(poros / poros.std() - 2.1, 0, 1)
tom = 0.10 * ruido(260, 500) * .5 - 0.085 * aneis + 0.016 * fibra - 0.06 * poros
claro = np.array([238, 206, 158.]); escuro = np.array([186, 138, 88.])
k = np.clip(0.16 - tom * 2.0, 0, 1)[..., None]
im = Image.fromarray(np.clip(claro * (1 - k) + escuro * k, 0, 255).astype("uint8"))
p = ImageDraw.Draw(im); e = W / 223
for sy in (-1, 1):
    for dy in (174, 232):
        for dx in (-26, 26):
            x, y = W / 2 + dx * e, H / 2 + sy * dy * e; r = 3.6 * e; p.ellipse((x - r, y - r, x + r, y + r), fill=(52, 34, 20), outline=(140, 98, 58), width=4)
im.save(sys.argv[1]); print(im.size)
