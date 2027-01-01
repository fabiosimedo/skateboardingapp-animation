"""Recorta os personagens em partes articuladas e tira o fundo dos acessorios.
Le imagens/ e escreve web/imagens/. So precisa rodar de novo se as imagens mudarem.
Requer: pip install pillow numpy scipy scikit-image
Uso: python3 ferramentas/preparar.py imagens web/imagens"""
import json, sys, os
import numpy as np
from PIL import Image, ImageFilter
from scipy import ndimage as nd
from skimage import measure, draw
SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
Z = 4  # ampliacao antes de tracar

def carregar(n):
    im = Image.open(f"{SRC}/{n}").convert("RGBA")
    b = Image.new("RGBA", im.size, "white"); b.alpha_composite(im)
    return np.asarray(b.convert("L")).astype(float) / 255

def suave(a, b, x): 
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)

def dist_seg(x, y, a, b):
    ax, ay = a; bx, by = b; dx, dy = bx - ax, by - ay
    t = np.clip(((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy), 0, 1)
    return np.hypot(x - ax - t * dx, y - ay - t * dy)

def aneis(m, pesos):
    """Contornos de um campo 0..1 ampliado, como [x,y,p1,p2,p3,...]."""
    m = np.pad(m, 2); res = []
    for c in measure.find_contours(m, 0.5):
        if len(c) < 12: continue
        c = measure.approximate_polygon(c, 0.35)
        if len(c) < 4: continue
        pts = [c[0]]
        for p, q in zip(c[:-1], c[1:]):
            k = int(np.hypot(*(q - p)) // (4 * Z)) + 1
            pts += [p + (q - p) * i / k for i in range(1, k + 1)]
        pts = np.array(pts[:-1]); x = (pts[:, 1] - 2) / Z; y = (pts[:, 0] - 2) / Z
        w = pesos(x, y) if pesos else [0 * x] * 3
        res.append([round(float(v), 2) for t in zip(x, y, *w) for v in t])
    return res

def personagem(nome, partes, soltas, espelho):
    g = carregar(nome); h, w = g.shape
    tinta = np.clip(nd.zoom(1 - g, Z, order=3), 0, 1)
    tinta = nd.gaussian_filter(tinta, 2.4)
    H, W = tinta.shape
    preto = tinta > .5
    rot, n = nd.label(~preto)
    fora = np.unique(np.r_[rot[0], rot[-1], rot[:, 0], rot[:, -1]])
    dentro = ~np.isin(rot, fora[fora > 0])
    sil = nd.gaussian_filter(dentro.astype(float), .8)
    comp, _ = nd.label(preto)
    saida = {"w": w, "h": h, "partes": {}}
    limpa = tinta.copy()
    for k, v in soltas.items():
        if len(v) == 4:  # retangulo x0,y0,x1,y1
            x0, y0, x1, y1 = [round(q * Z) for q in v]; m = np.zeros_like(preto); m[y0:y1, x0:x1] = True
            saida["partes"][k] = {"tinta": aneis(np.where(m, tinta, 0), None), "pivo": [(v[0]+v[2])/2, (v[1]+v[3])/2]}
            limpa[m] = 0; continue
        cx, cy, r = v
        yy, xx = np.mgrid[0:H, 0:W]; alvo = np.hypot(xx / Z - cx, yy / Z - cy) < r
        ids = [i for i in np.unique(comp[alvo]) if i]
        # so componentes inteiramente proximos (nao o contorno)
        ids = [i for i in ids if np.hypot(np.argwhere(comp == i)[:, 1] / Z - cx, np.argwhere(comp == i)[:, 0] / Z - cy).max() < r + 14]
        m = nd.binary_dilation(np.isin(comp, ids), iterations=5)
        saida["partes"][k] = {"tinta": aneis(np.where(m, tinta, 0), None), "pivo": [cx, cy]}
        limpa[m] = 0
    for k, p in partes.items():
        m = draw.polygon2mask((H, W), [(y * Z, x * Z) for x, y in p["area"]])
        saida["partes"][k] = {"tinta": aneis(np.where(m, limpa, 0), p.get("pesos")), "fundo": aneis(np.where(m, sil, 0), p.get("pesos")), "pivo": p["pivo"]}
    return saida

M = 133.5
bot = {
 "pernaE": {"area": [(100,166),(121.5,166),(121.5,264),(70,264),(70,200),(92,195)], "pivo": [[118,168],[101,209],[95,255]],
    "pesos": lambda x, y: [suave(166, 174, y), suave(206, 210, y), 0*x]},
 # So a bota, para os pes poderem seguir o skate no ollie; ali a canela e desenhada a parte.
 "botaE": {"area": [(70,206.5),(121.5,206.5),(121.5,264),(70,264)], "pivo": [[93.5,259.5],[101,208]]},
 "tronco": {"area": [(98,87),(169,87),(171,140),(157,142),(157,173),(111,173),(111,142),(96,140)], "pivo": [[M,170]]},
 "bracoE": {"area": [(40,86),(97.5,86),(104,90),(104,100),(96,106),(92,200),(40,200)], "pivo": [[100,94],[79,126],[72,162]],
    "pesos": lambda x, y: [suave(0, 7, 101 - x), suave(122, 127, y), suave(159, 164, y)]},
 "cabeca": {"area": [(105,5),(162,5),(162,84),(155.5,87.4),(111.5,87.4),(105,84)], "pivo": [[M,88]]},
}
bsolta = {"visor": (117.6,42.5,149.4,66.8), "boca": (125,66.8,142,80.8)}
C = 121.7
et = {
 "pernaE": {"area": [(93,205),(C,205),(C,323),(65,323),(65,262),(93,250)], "pivo": [[108,212],[107,252],[107,290]],
    "pesos": lambda x, y: [suave(205, 224, y), suave(242, 262, y), suave(282, 294, y)]},
 "tronco": {"area": [(100,119),(111,119),(111,112),(132.4,112),(132.4,119),(143.4,119),(141.6,146),(142.3,160),(146,180),(151.4,203),(151.4,213),(92,213),(92,203),(97.4,180),(101.1,160),(101.8,146)], "pivo": [[C,210]]},
 "bracoE": {"area": [(50,118),(101.8,118),(101.8,146),(101.1,160),(97.4,180),(92,203),(94,245),(50,245)], "pivo": [[99,133],[84,190],[77,212]],
    "pesos": lambda x, y: [suave(0, 26, dist_seg(x, y, (101.8,120), (101.8,146))), suave(178, 202, y), suave(204, 216, y)]},
 "cabeca": {"area": [(60,2),(184,2),(184,80),(150,111),(128.5,112),(114.9,112),(94,111),(60,80)], "pivo": [[C,112]]},
}
esolta = {"olhoE": (95.7,67.5,16), "olhoD": (147.8,67.5,16), "boca": (121.7,97,8)}

def espelhar(d, eixo, nomes):
    for n in nomes:
        p = d["partes"][n + "E"]
        def e(r):
            r = list(r); r[0::5] = [round(2*eixo - v, 2) for v in r[0::5]]; return r
        d["partes"][n + "D"] = {"tinta": [e(r) for r in p["tinta"]], "fundo": [e(r) for r in p["fundo"]], "pivo": [[2*eixo - a, b] for a, b in p["pivo"]]}
b = personagem("bot_v001.png", bot, bsolta, M); espelhar(b, M, ["perna", "braco", "bota"])
e = personagem("et_v001.png", et, esolta, C); espelhar(e, C, ["perna", "braco"])
json.dump({"bot": b, "et": e}, open(f"{OUT}/personagens.json", "w"), separators=(",", ":"))

# Borda inferior do bone, marcada a mao: a sombra sob a aba e tao escura quanto o tecido.
ABA = [(40,1150),(60,1178),(85,1175),(130,1155),(180,1126),(240,1125),(320,1141),(400,1176),(500,1229),(600,1284),(700,1319),(790,1327),(880,1311),(960,1276),(1050,1216),(1130,1151),(1200,1086),(1245,1041),(1300,1031),(1500,1009),(1530,996),(1552,900)]
def chapeu(nome, destino, corte, borda=None, larg=760):
    im = Image.open(f"{SRC}/{nome}").convert("RGB"); a = np.asarray(im).astype(float).mean(2)
    m = a < corte
    if borda:
        m &= draw.polygon2mask(m.shape, [(y, x) for x, y in [(0, 0), (0, 1150)] + borda + [(1631, 900), (1631, 0)]])
    m = nd.binary_closing(m, iterations=3); r, n = nd.label(m)
    m = r == (np.argmax(nd.sum(m, r, range(1, n + 1))) + 1)
    m = nd.binary_fill_holes(m); m = nd.binary_opening(m, iterations=4); m = nd.binary_erosion(m, iterations=1)
    al = Image.fromarray((nd.gaussian_filter(m.astype(float), 1.1) * 255).astype("uint8"))
    im.putalpha(al); im = im.crop(al.getbbox()); im = im.resize((larg, round(im.height * larg / im.width)), Image.LANCZOS)
    im.save(f"{OUT}/{destino}", quality=90, method=6); print(destino, im.size)
chapeu("bone_marca.webp", "bone.webp", 105, ABA); chapeu("bucket-preto-frente.png", "bucket.webp", 70)

s = Image.open(f"{SRC}/brand_deck_avif.png").convert("RGB")
a = np.asarray(s).astype(float); m = Image.new("L", (s.width*4, s.height*4), 0)
from PIL import ImageDraw
ImageDraw.Draw(m).rounded_rectangle((188*4, 45*4, 411*4, 855*4), radius=111*4, fill=255)
s.putalpha(m.resize(s.size, Image.LANCZOS)); s = s.crop((186, 43, 413, 857)); s.save(f"{OUT}/shape.webp", quality=90, method=6)
p = Image.open(f"{SRC}/skateboardingapp_pill_new.png").convert("RGBA"); p.save(f"{OUT}/marca.webp", quality=92, method=6)

# ---------- quadrados da colagem ----------
os.makedirs(f"{OUT}/colagem", exist_ok=True)
Q = 800
def quadrado(im, destino):
    im.resize((Q, Q), Image.LANCZOS).save(f"{OUT}/colagem/{destino}", quality=90, method=6)
# Fotos quase quadradas: completa em cima e embaixo repetindo o fundo, sem cortar o produto.
for nome, destino in [("bone_marca.webp", "bone.webp"), ("bucket-preto-frente.png", "bucket-frente.webp"), ("bucket-preto-angulo.png", "bucket-angulo.webp")]:
    a = np.asarray(Image.open(f"{SRC}/{nome}").convert("RGB")); f = a.shape[1] - a.shape[0]
    quadrado(Image.fromarray(np.pad(a, ((f // 2, f - f // 2), (0, 0), (0, 0)), mode="edge")), destino)
# A arte do desafio e larga: a marca vai para cima e o texto para baixo, no mesmo fundo preto.
d = Image.open(f"{SRC}/og-desafio.jpg").convert("RGB")
fundo = Image.new("RGB", (Q, Q), d.getpixel((20, 20)))
marca = d.crop((110, 86, 476, 500)); texto = d.crop((548, 168, 1198, 498))
marca = marca.resize((round(marca.width * 350 / marca.height), 350), Image.LANCZOS)
texto = texto.resize((670, round(texto.height * 670 / texto.width)), Image.LANCZOS)
fundo.paste(marca, ((Q - marca.width) // 2, 34)); fundo.paste(texto, ((Q - 670) // 2, 404))
quadrado(fundo, "desafio.webp")
