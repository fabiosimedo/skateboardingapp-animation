#!/usr/bin/env python3
"""Monta o som do ollie a partir da gravacao real em audio/ollie_real.flac.
A animacao esta em camera lenta e a gravacao nao. Em vez de esticar o audio, o que borra as batidas,
cada parte entra inteira no momento certo: rodas, batida do tail, ar, pouso e rodas de novo.
Os instantes da animacao vem de src/ollie.blood, entao o som acompanha mudancas de tempo.
So os graves, que o microfone quase nao pegou, e um vento leve sao criados por codigo.

Uso:     python3 ferramentas/som_ollie.py      cria web/audio/ollie.mp3
Requer:  ffmpeg e  pip install numpy scipy
"""
import os, re, subprocess
import numpy as np
from scipy.ndimage import gaussian_filter1d, minimum_filter1d, uniform_filter1d
from scipy.signal import butter, sosfilt

# Instantes dentro da gravacao, em segundos.
TAIL, VOO, POUSO = 1.346, (1.58, 1.88), 1.909
# Volumes, em dB. Mexa aqui para deixar uma parte mais forte ou mais fraca.
DB_RODAS, DB_TAIL, DB_POUSO, DB_AR, DB_GRAVES, DB_ECO = 0, 7.5, 2.0, 2, -10, -15

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
fonte = open(os.path.join(RAIZ, "src", "ollie.blood"), encoding="utf-8").read()
valor = lambda n: float(re.search(rf"{n}: f32 = ([\d.]+)", fonte)[1])
DUR, BATE, CHEGA = valor("OLLIE_DURACAO"), valor("OLLIE_BATE"), valor("OLLIE_POUSA") - 0.01
SR = 48000; N = int(DUR * SR); t = np.arange(N) / SR
rng = np.random.default_rng(11)
bruto = subprocess.run(["ffmpeg", "-v", "error", "-i", os.path.join(RAIZ, "audio", "ollie_real.flac"), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
real = np.frombuffer(bruto, "f4").reshape(-1, 2).astype(float); FIM = len(real) / SR

db = lambda v: 10 ** (v / 20)
am = lambda s: int(round(s * SR))
def suave(x, a, b): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def filtro(x, tipo, f, o=2): return sosfilt(butter(o, f, tipo, fs=SR, output="sos"), x, axis=0)
def trecho(a, b, entra=.01, sai=.01):
    """Pedaco da gravacao com emendas de potencia constante."""
    x = real[am(a):am(b)].copy(); i, j = am(entra), am(sai)
    x[:i] *= np.sqrt(np.linspace(0, 1, i))[:, None]; x[-j:] *= np.sqrt(np.linspace(1, 0, j))[:, None]; return x
def por(faixa, x, quando):
    """Soma `x` na faixa; o que passa do fim volta ao comeco, e o loop emenda."""
    np.add.at(faixa, (am(quando) + np.arange(len(x))) % N, x)
def ganho(x, forma): return x * np.asarray(forma)[:, None]

# Limpa o ronco de vento no microfone e nivela as rodas aos poucos, sem tocar nas batidas.
real = filtro(real, "highpass", 55)
volume = np.sqrt(gaussian_filter1d((real ** 2).mean(1), .09 * SR)); alvo = np.median(volume[am(.1):am(.8)])
nivel = np.clip((alvo / volume) ** .65, .35, 1.0)
x = np.arange(len(real)) / SR
nivel = 1 + (nivel - 1) * np.clip(suave(x, POUSO + .12, POUSO + .5) + 1 - suave(x, TAIL - .5, TAIL - .2), 0, 1)
real = ganho(real, nivel)

rodas, tail, ar, pouso = (np.zeros((N, 2)) for _ in range(4))
# Rodas antes: os 1,3 s reais logo antes da batida. O que falta no comeco vem do fim da gravacao, de tras para frente:
# em som de rodas isso nao se percebe e o loop emenda sozinho.
antes = trecho(.02, TAIL, .16, .002); por(rodas, antes, BATE - TAIL + .02)
falta = BATE - TAIL + .02 + .16
volta = real[am(FIM - .03 - falta):am(FIM - .03)][::-1].copy(); k = am(.16)
volta[-k:] *= np.sqrt(np.linspace(1, 0, k))[:, None]; e = am(DUR - CHEGA) ; sobra = am(FIM - POUSO) - e
j = max(480, min(sobra - 64, am(.1))); volta[:j] *= np.sqrt(np.linspace(0, 1, j))[:, None]; por(rodas, volta, 0)
# Batida do tail, com o arrasto do tenis que vem colado nela.
b = trecho(TAIL, VOO[1], .0005, .12); u = np.arange(len(b)) / SR
por(tail, ganho(b, .55 + .45 * np.exp(-u / .06)), BATE)
# No ar: o ambiente real do voo, em pedacos sobrepostos para durar a camera lenta.
g = am(.24); janela = np.hanning(g)
for q in np.arange(BATE + .12, CHEGA + .1, .12):
    a = am(rng.uniform(VOO[0], VOO[1] - .24)); p = real[a:a + g]; por(ar, ganho(p[::-1] if rng.random() < .5 else p, janela), q)
ar *= (suave(t, BATE + .1, BATE + .6) * (1 - suave(t, CHEGA - .02, CHEGA + .02)))[:, None]
# Pouso e rodas depois: a gravacao inteira, sem cortes.
c = real[am(POUSO):am(POUSO) + e + j].copy(); c[:24] *= np.linspace(0, 1, 24)[:, None]; c[-j:] *= np.sqrt(np.linspace(1, 0, j))[:, None]
u = np.arange(len(c)) / SR; forte = np.exp(-np.clip(u - .05, 0, None) / .07)
por(pouso, ganho(c, 1 + (db(DB_POUSO) - 1) * forte), CHEGA)

# Peso: ressonancias graves curtas embaixo das batidas reais, na mesma hora delas.
def grave(quando, modos):
    u = np.arange(am(.4)) / SR; o = np.zeros(N); y = sum(f * np.exp(-u / q) * np.sin(2 * np.pi * h * u) for h, q, f in modos); o[am(quando):am(quando) + len(u)] = y / np.abs(y).max(); return o
graves = .55 * grave(BATE, [(112, .045, 1), (190, .035, .6)]) + 1.0 * grave(CHEGA + .004, [(70, .085, 1), (118, .055, .8), (196, .035, .4)])
# Ronco grave e discreto das rodas no chao.
ronco = filtro(np.tile(rng.standard_normal(N), 2), "bandpass", [60, 170])[N:]; ronco /= ronco.std()
chao = 1 - .5 * suave(t, 1.9, 2.08) - .5 * suave(t, BATE - .02, BATE + .05) + suave(t, CHEGA, CHEGA + .04) * (1 + .6 * np.exp(-np.clip(t - CHEGA, 0, None) / .25))
vento = filtro(np.tile(rng.standard_normal(N), 2), "bandpass", [250, 1100], 1)[N:]; vento /= vento.std()
vento *= (suave(t, BATE + .25, 3.4) - suave(t, CHEGA - .5, CHEGA - .03)) * .009

batidas = tail * db(DB_TAIL) + ganho(pouso, suave(t, CHEGA - .01, CHEGA) * np.exp(-np.clip(t - CHEGA - .04, 0, None) / .05))
# Eco curto de rua, para a batida soar no mesmo lugar que a imagem.
n = am(.45); d = np.arange(n) / SR; eco = np.zeros((N, 2))
for l in (0, 1):
    r = rng.standard_normal(n) * np.exp(-d / .10) * suave(d, .012, .03); r = filtro(r, "bandpass", [280, 3200], 1); r /= np.sqrt((r ** 2).sum())
    eco[:, l] = np.convolve(batidas[:, l], r)[:N]
y = rodas * db(DB_RODAS) + pouso + tail * db(DB_TAIL) + ar * db(DB_AR) + (graves * db(DB_GRAVES) + ronco * chao * .012 + vento)[:, None] + eco * db(DB_ECO)
# Sobe o conjunto e segura so os picos, para soar bem no celular.
y *= db(2.5); y = np.where(np.abs(y) > .5, np.sign(y) * (.5 + .45 * np.tanh((np.abs(y) - .5) / .45)), y)
pico = np.abs(y).max(1); teto = db(-2.2)
red = np.minimum(1, teto / np.maximum(pico, 1e-9)); w = am(.003)
red = uniform_filter1d(minimum_filter1d(red, 2 * w + 1), w * 2 + 1); y *= red[:, None]
os.makedirs(os.path.join(RAIZ, "web", "audio"), exist_ok=True)
saida = os.path.join(RAIZ, "web", "audio", "ollie.mp3")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", "-", "-c:a", "libmp3lame", "-b:a", "192k", saida], input=y.astype("float32").tobytes(), check=True)
print("Pronto:", saida, f"batida {BATE}s, pouso {CHEGA:.2f}s, limitador ate {20 * np.log10(red.min()):.1f} dB")
